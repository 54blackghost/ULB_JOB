// ============================================================================
// ULB JOB : PAIEMENTS (Supabase Edge Function « payments »)
// ============================================================================
// Trois usages, une seule adresse :
//   { action: "checkout", product }   → ouvre la page de paiement du prestataire
//   { action: "status", payment_id }  → vérifie un paiement de la personne connectée
//   webhook du prestataire (signé)    → vérifie les paiements en attente
//
// Règle d'or : un paiement n'est validé qu'après avoir interrogé le prestataire.
// Ni l'adresse de retour ni le contenu du webhook ne suffisent.
//
// Secrets à créer (Dashboard > Edge Functions > Secrets) :
//   SITE_URL          adresse du site
//   PAYMENT_PROVIDER  notchpay (tests) ou saspay (production)
//   Tests      : NOTCHPAY_PUBLIC_KEY (clé de test), NOTCHPAY_WEBHOOK_HASH
//   Production : SASPAY_BASE_URL, SASPAY_SECRET_KEY, SASPAY_WEBHOOK_SECRET
// « Verify JWT » doit être désactivé : le prestataire n'a pas de compte sur le
// site. L'identité des membres est vérifiée ici, dans getUser.
//
// Seul le prestataire actif peut valider un paiement : après le passage en
// production, un achat de test resté en attente ne peut plus ouvrir de droits.
// ============================================================================

type Env = (name: string) => string | undefined;
type Payment = {
  id: string;
  user_id: string;
  status: string;
  provider_session_id: string | null;
  checkout_url: string | null;
};
type NewPayment = Payment & {
  amount: number;
  currency: string;
  email: string;
  name: string;
  label: string;
};
type Result =
  | { status: "pending" }
  | { status: "failed" }
  | { status: "paid"; amount: number; currency: string; reference: string | null };
type Provider = {
  successEvent: string;
  create: (payment: NewPayment, returnUrl: string) => Promise<{ id: string; url: string }>;
  read: (sessionId: string, paymentId: string) => Promise<Result>;
  isSigned: (request: Request, body: string) => Promise<boolean>;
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

// Les sessions Notch Pay portent ce préfixe : il distingue les achats de test.
const TEST_PREFIX = "notchpay:";
const providerOf = (sessionId: string) => (sessionId.startsWith(TEST_PREFIX) ? "notchpay" : "saspay");

const checkHmac = async (secret: string, signature: string | null, text: string) => {
  if (!/^[0-9a-f]{64}$/i.test(signature ?? "")) return false;
  const encode = (value: string) => new TextEncoder().encode(value);
  const algorithm = { name: "HMAC", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("raw", encode(secret), algorithm, false, ["verify"]);
  const bytes = Uint8Array.from(signature!.match(/../g)!, (hex) => parseInt(hex, 16));
  return crypto.subtle.verify("HMAC", key, bytes, encode(text));
};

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

  // ---------------------------------------------------------------- prestataires
  const call = async (name: string, url: string, authorization: string, body?: unknown) => {
    const response = await fetcher(url, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: authorization,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result || result.success === false)
      throw new Error(`${name} (${response.status}) : ${JSON.stringify(result?.error ?? result?.message ?? null)}`);
    return result;
  };

  // https://developer.notchpay.co/api-reference/payments
  const notchpayCall = (path: string, body?: unknown) => {
    const key = need("NOTCHPAY_PUBLIC_KEY");
    // Notch Pay sert uniquement aux tests : une clé réelle débiterait de l'argent.
    if (!key.includes("test")) throw new Error("NOTCHPAY_PUBLIC_KEY doit être une clé de test.");
    return call("Notch Pay", `https://api.notchpay.co/payments${path}`, key, body);
  };
  const notchpay: Provider = {
    successEvent: "payment.complete",
    create: async (payment, returnUrl) => {
      const { transaction, authorization_url } = await notchpayCall("", {
        amount: payment.amount,
        currency: payment.currency,
        customer: { name: payment.name, email: payment.email },
        description: `ULB JOB : ${payment.label}`,
        // Unique à chaque essai : Notch Pay peut refuser une référence déjà utilisée.
        reference: `${payment.id}-${Date.now().toString(36)}`,
        callback: returnUrl,
      });
      if (!transaction?.reference) throw new Error("Réponse Notch Pay sans référence.");
      return { id: TEST_PREFIX + transaction.reference, url: authorization_url };
    },
    read: async (sessionId) => {
      const reference = sessionId.slice(TEST_PREFIX.length);
      const { transaction } = await notchpayCall(`/${encodeURIComponent(reference)}`);
      if (transaction?.reference !== reference)
        throw new Error(`Réponse Notch Pay sans rapport avec ${reference}`);
      const { status, amount, currency } = transaction;
      if (["failed", "canceled", "cancelled", "expired"].includes(status)) return { status: "failed" };
      if (status !== "complete") return { status: "pending" };
      return { status: "paid", amount: Number(amount), currency, reference: sessionId };
    },
    isSigned: (request, body) =>
      checkHmac(need("NOTCHPAY_WEBHOOK_HASH"), request.headers.get("X-Notch-Signature"), body),
  };

  // https://docs.saspay.me
  const saspayCall = async (path: string, body?: unknown) => {
    const url = `${need("SASPAY_BASE_URL").replace(/\/+$/, "")}/checkout-sessions/${path}`;
    const result = await call("SasPay", url, `Bearer ${need("SASPAY_SECRET_KEY")}`, body);
    return result.data ?? result;
  };
  const saspay: Provider = {
    successEvent: "transaction.success",
    create: async (payment, returnUrl) => {
      const session = await saspayCall("", {
        amount: `${payment.amount}.00`,
        currency: payment.currency,
        customer_email: payment.email,
        customer_name: payment.name,
        description: `ULB JOB : ${payment.label}`,
        return_url: returnUrl,
        metadata: { payment_id: payment.id },
        expires_at: new Date(Date.now() + 3_600_000).toISOString(),
      });
      return { id: String(session.id), url: session.checkout_url };
    },
    read: async (sessionId, paymentId) => {
      const path = `${encodeURIComponent(sessionId)}/`;
      const { status, transaction_reference } = await saspayCall(`${path}status/`);
      if (status === "EXPIRED" || status === "CANCELLED") return { status: "failed" };
      if (status !== "PAID") return { status: "pending" };
      const session = await saspayCall(path);
      if (session.metadata?.payment_id !== paymentId)
        throw new Error(`Session SasPay sans rapport avec le paiement ${paymentId}`);
      const { amount, currency } = session;
      return { status: "paid", amount: Number(amount), currency, reference: transaction_reference ?? null };
    },
    isSigned: async (request, body) => {
      const timestamp = request.headers.get("X-Webhook-Timestamp") ?? "";
      const age = Math.abs(Date.now() / 1000 - Number(timestamp));
      if (!timestamp || !(age <= 300)) return false;
      const signature = request.headers.get("X-Webhook-Signature");
      return checkHmac(need("SASPAY_WEBHOOK_SECRET"), signature, `${timestamp}.${body}`);
    },
  };

  const active = (): [string, Provider] => {
    const name = need("PAYMENT_PROVIDER").toLowerCase();
    if (name === "notchpay") return [name, notchpay];
    if (name === "saspay") return [name, saspay];
    throw new Error("PAYMENT_PROVIDER doit valoir notchpay ou saspay.");
  };

  const fail = (id: string) => database("rpc/settle_payment", { payment: id, outcome: "failed" });

  /** Interroge le prestataire et enregistre le résultat. Renvoie pending, paid ou failed. */
  const sync = async (payment: Payment): Promise<string> => {
    const sessionId = payment.provider_session_id;
    if (payment.status === "paid" || !sessionId) return payment.status;
    const [name, provider] = active();
    if (providerOf(sessionId) !== name) return fail(payment.id);
    const result = await provider.read(sessionId, payment.id);
    if (result.status === "failed") return fail(payment.id);
    if (result.status === "pending") return "pending";
    return database("rpc/settle_payment", {
      payment: payment.id,
      outcome: "paid",
      paid_amount: result.amount,
      paid_currency: result.currency,
      reference: result.reference,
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
    const [, provider] = active();
    const returnUrl = `${need("SITE_URL").replace(/\/+$/, "")}/payment?id=${payment.id}`;
    const session = await provider.create(payment, returnUrl);
    const url = await database("rpc/attach_checkout", {
      payment: payment.id,
      session_id: session.id,
      url: session.url,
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
  // Le contenu du webhook n'est pas cru : on revérifie les achats récents non
  // payés. Une erreur renvoie 500 pour que le prestataire réessaie.
  const webhook = async (request: Request) => {
    const body = await request.text();
    const [name, provider] = active();
    if (!(await provider.isSigned(request, body))) return reply({ error: "Signature invalide." }, 401);
    const { event, type } = JSON.parse(body);
    if ((event ?? type) !== provider.successEvent) return reply({ received: true });
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const waiting: Payment[] = await database(
      `payments?status=neq.paid&provider_session_id=not.is.null&created_at=gte.${since}&order=created_at.desc&limit=50&${columns}`,
    );
    const results = await Promise.allSettled(
      waiting.filter((p) => providerOf(p.provider_session_id!) === name).map(sync),
    );
    const failures = results.filter((r) => r.status === "rejected");
    failures.forEach((f) => console.error((f as PromiseRejectedResult).reason));
    return reply({ received: true }, failures.length ? 500 : 200);
  };

  return async (request: Request): Promise<Response> => {
    if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (request.method !== "POST") return reply({ error: "Méthode non autorisée." }, 405);
    try {
      if (["X-Webhook-Signature", "X-Notch-Signature"].some((h) => request.headers.has(h)))
        return await webhook(request);
      const userId = await getUser(request);
      const body = await request.json().catch(() => ({}));
      if (body?.action === "checkout") return reply(await checkout(userId, body.product));
      if (body?.action === "status") return reply(await status(userId, body.payment_id));
      throw new PublicError("Action inconnue.");
    } catch (error) {
      if (error instanceof PublicError) return reply({ error: error.message }, error.status);
      console.error(error); // visible dans Edge Functions > payments > Logs
      return reply({ error: unavailable }, 502);
    }
  };
};

// « Deno » n'existe que chez Supabase : les tests importent createHandler seul.
const runtime = (globalThis as any).Deno;
if (runtime) runtime.serve(createHandler((name) => runtime.env.get(name)));
