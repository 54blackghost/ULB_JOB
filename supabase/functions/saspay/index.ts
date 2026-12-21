// ============================================================================
// ULB JOB : PAIEMENTS SASPAY (Supabase Edge Function « saspay »)
// ============================================================================
// Trois usages, une seule adresse :
//   { action: "checkout", product }   → ouvre une page de paiement SasPay
//   { action: "status", payment_id }  → vérifie un paiement de la personne connectée
//   webhook SasPay (en-tête signé)    → vérifie les paiements en attente
//
// Règle d'or : un paiement n'est validé qu'après avoir interrogé SasPay avec la
// clé secrète. Ni l'adresse de retour ni le contenu du webhook ne suffisent.
//
// Secrets à créer (Dashboard > Edge Functions > Secrets) :
//   SASPAY_SECRET_KEY, SASPAY_WEBHOOK_SECRET, SASPAY_BASE_URL, SITE_URL
// « Verify JWT » doit être désactivé : SasPay n'a pas de compte sur le site.
// L'identité des membres est vérifiée ici, dans getUser.
// ============================================================================

type Env = (name: string) => string | undefined;
type Payment = {
  id: string;
  user_id: string;
  status: string;
  provider_session_id: string | null;
  checkout_url: string | null;
};

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

/** Erreur dont le message peut être montré au membre. */
class PublicError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

const unavailable = "Le paiement est momentanément indisponible. Réessaie plus tard.";

export const createHandler = (env: Env, fetcher: typeof fetch = fetch) => {
  const need = (name: string) => {
    const value = env(name)?.trim();
    if (!value) throw new Error(`Secret manquant : ${name}`);
    return value;
  };

  // ---------------------------------------------------------------- Supabase
  const database = async (path: string, body?: unknown) => {
    const key = need("SUPABASE_SERVICE_ROLE_KEY");
    const response = await fetcher(`${need("SUPABASE_URL")}/rest/v1/${path}`, {
      method: body ? "POST" : "GET",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => null);
    if (response.ok) return data;
    // P0001 / 42501 avec un texte en français : règle métier de la base.
    if (data?.code === "P0001") throw new PublicError(data.message);
    throw new Error(`Base de données (${response.status}) : ${data?.message}`);
  };

  const getUser = async (request: Request) => {
    const authorization = request.headers.get("Authorization");
    if (!authorization) throw new PublicError("Connecte-toi pour continuer.", 401);
    const response = await fetcher(`${need("SUPABASE_URL")}/auth/v1/user`, {
      headers: { apikey: need("SUPABASE_SERVICE_ROLE_KEY"), Authorization: authorization },
    });
    const user = response.ok ? await response.json() : null;
    if (!user?.id) throw new PublicError("Ta session a expiré. Reconnecte-toi.", 401);
    return user.id as string;
  };

  // ---------------------------------------------------------------- SasPay
  const saspay = async (path: string, body?: unknown) => {
    const response = await fetcher(`${need("SASPAY_BASE_URL").replace(/\/+$/, "")}${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${need("SASPAY_SECRET_KEY")}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.success === false)
      throw new Error(`SasPay (${response.status}) : ${JSON.stringify(result?.error ?? null)}`);
    return result?.data ?? result;
  };

  /** Interroge SasPay et enregistre le résultat. Renvoie pending, paid ou failed. */
  const sync = async (payment: Payment): Promise<string> => {
    if (payment.status === "paid" || !payment.provider_session_id) return payment.status;
    const path = `/checkout-sessions/${encodeURIComponent(payment.provider_session_id)}/`;
    const { status, transaction_reference } = await saspay(`${path}status/`);
    if (status === "EXPIRED" || status === "CANCELLED")
      return database("rpc/settle_payment", { payment: payment.id, outcome: "failed" });
    if (status !== "PAID") return "pending";
    const session = await saspay(path);
    if (session.metadata?.payment_id !== payment.id)
      throw new Error(`Session SasPay sans rapport avec le paiement ${payment.id}`);
    return database("rpc/settle_payment", {
      payment: payment.id,
      outcome: "paid",
      paid_amount: Number(session.amount),
      paid_currency: session.currency,
      reference: transaction_reference ?? null,
    });
  };

  // ---------------------------------------------------------------- actions
  const checkout = async (userId: string, product: unknown) => {
    const start = () => database("rpc/start_payment", { buyer: userId, wanted: String(product) });
    let payment = await start();
    if (payment.provider_session_id) {
      const status = await sync(payment);
      if (status === "paid") return { payment_id: payment.id, status };
      if (status === "pending") return { payment_id: payment.id, checkout_url: payment.checkout_url };
      payment = await start(); // l'ancienne session est expirée ou annulée
    }
    const session = await saspay("/checkout-sessions/", {
      amount: `${payment.amount}.00`,
      currency: payment.currency,
      customer_email: payment.email,
      customer_name: payment.name,
      description: `ULB JOB : ${payment.label}`,
      return_url: `${need("SITE_URL").replace(/\/+$/, "")}/payment?id=${payment.id}`,
      metadata: { payment_id: payment.id },
      expires_at: new Date(Date.now() + 3_600_000).toISOString(),
    });
    const url = await database("rpc/attach_checkout", {
      payment: payment.id,
      session_id: String(session.id),
      url: session.checkout_url,
    });
    return { payment_id: payment.id, checkout_url: url };
  };

  const columns = "select=id,user_id,status,provider_session_id,checkout_url";
  const status = async (userId: string, id: unknown) => {
    if (!/^[0-9a-f-]{36}$/i.test(String(id))) throw new PublicError("Paiement introuvable.", 404);
    const [payment] = await database(`payments?id=eq.${id}&user_id=eq.${userId}&${columns}`);
    if (!payment) throw new PublicError("Paiement introuvable.", 404);
    return { status: await sync(payment) };
  };

  // ---------------------------------------------------------------- webhook
  const isSigned = async (request: Request, body: string) => {
    const signature = request.headers.get("X-Webhook-Signature") ?? "";
    const timestamp = request.headers.get("X-Webhook-Timestamp") ?? "";
    const age = Math.abs(Date.now() / 1000 - Number(timestamp));
    if (!/^[0-9a-f]{64}$/i.test(signature) || !timestamp || !(age <= 300)) return false;
    const encode = (text: string) => new TextEncoder().encode(text);
    const key = await crypto.subtle.importKey(
      "raw",
      encode(need("SASPAY_WEBHOOK_SECRET")),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const bytes = Uint8Array.from(signature.match(/../g)!, (hex) => parseInt(hex, 16));
    return crypto.subtle.verify("HMAC", key, bytes, encode(`${timestamp}.${body}`));
  };

  // Le webhook n'indique pas la session concernée : on revérifie les achats
  // récents non payés. Une erreur renvoie 500 pour que SasPay réessaie.
  const webhook = async (request: Request) => {
    const body = await request.text();
    if (!(await isSigned(request, body))) return reply({ error: "Signature invalide." }, 401);
    if (JSON.parse(body).event !== "transaction.success") return reply({ received: true });
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const waiting: Payment[] = await database(
      `payments?status=neq.paid&provider_session_id=not.is.null&created_at=gte.${since}&order=created_at.desc&limit=50&${columns}`,
    );
    const results = await Promise.allSettled(waiting.map(sync));
    const failures = results.filter((r) => r.status === "rejected");
    failures.forEach((f) => console.error((f as PromiseRejectedResult).reason));
    return reply({ received: true }, failures.length ? 500 : 200);
  };

  return async (request: Request): Promise<Response> => {
    if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (request.method !== "POST") return reply({ error: "Méthode non autorisée." }, 405);
    try {
      if (request.headers.has("X-Webhook-Signature")) return await webhook(request);
      const userId = await getUser(request);
      const body = await request.json().catch(() => ({}));
      if (body?.action === "checkout") return reply(await checkout(userId, body.product));
      if (body?.action === "status") return reply(await status(userId, body.payment_id));
      throw new PublicError("Action inconnue.");
    } catch (error) {
      if (error instanceof PublicError) return reply({ error: error.message }, error.status);
      console.error(error); // visible dans Edge Functions > saspay > Logs
      return reply({ error: unavailable }, 502);
    }
  };
};

// « Deno » n'existe que chez Supabase : les tests importent createHandler seul.
const runtime = (globalThis as any).Deno;
if (runtime) runtime.serve(createHandler((name) => runtime.env.get(name)));
