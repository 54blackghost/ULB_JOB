// @vitest-environment node
// Teste la vraie Edge Function avec de faux prestataires et une fausse base : aucun appel réseau.
import { createHmac } from "node:crypto";
import { beforeEach, expect, test, vi } from "vitest";
import { createHandler } from "../../../supabase/functions/payments/index.ts";

const env = {
  SUPABASE_URL: "https://db.test",
  SUPABASE_SERVICE_ROLE_KEY: "service",
  SASPAY_BASE_URL: "https://sandbox-api.saspay.me/api/v1/",
  SASPAY_SECRET_KEY: "sk_test",
  SASPAY_WEBHOOK_SECRET: "whsec",
  SITE_URL: "https://ulb.test/",
  NOTCHPAY_PUBLIC_KEY: "pk_test_1",
  NOTCHPAY_WEBHOOK_HASH: "hsk_test_1",
};
const paymentId = "11111111-1111-4111-8111-111111111111";
let payment, session, requests, settled, down, notch;

const fetcher = async (url, { method, headers, body } = {}) => {
  const path = url.replace(/^https:\/\/[^/]+/, "");
  const data = body && JSON.parse(body);
  requests.push({ url, path, method, headers, data });
  const json = (value, status = 200) => Response.json(value, { status });
  if (path === "/auth/v1/user")
    return headers.Authorization === "Bearer jwt" ? json({ id: "u1" }) : json({}, 401);
  if (path.endsWith("/rpc/start_payment"))
    return data.wanted === "gold"
      ? json({ code: "P0001", message: "Produit inconnu." }, 400)
      : json(payment);
  if (path.endsWith("/rpc/attach_checkout")) return json(data.url);
  if (path.endsWith("/rpc/settle_payment")) {
    settled.push(data);
    return json(data.outcome);
  }
  if (path.startsWith("/rest/v1/payments")) return json([payment]);
  if (down) return json({ success: false, error: { message: "panne" } }, 500);
  if (url === "https://api.notchpay.co/payments")
    return json({ transaction: { reference: "trx.1" }, authorization_url: "https://pay.notchpay.co/trx.1" }, 201);
  if (url.startsWith("https://api.notchpay.co/payments/")) return json({ transaction: notch }, 202);
  if (path.endsWith("/status/"))
    return json({ status: session.status, transaction_reference: "REF1" });
  if (path === "/api/v1/checkout-sessions/")
    return json({ success: true, data: { id: "s-new", checkout_url: "https://pay.saspay.me/x" } }, 201);
  return json({ success: true, data: session });
};
const handler = createHandler((name) => env[name], fetcher);
const post = (body, headers = { Authorization: "Bearer jwt" }) =>
  handler(
    new Request("https://f.test/payments", {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const webhook = (event, { secret = "whsec", age = 0, tamper = "" } = {}) => {
  const body = JSON.stringify({ event, data: { amount: "5000.00" } });
  const timestamp = String(Math.floor(Date.now() / 1000) - age);
  const signature = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return post(body + tamper, { "X-Webhook-Signature": signature, "X-Webhook-Timestamp": timestamp });
};

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  Object.assign(env, { PAYMENT_PROVIDER: "saspay", NOTCHPAY_PUBLIC_KEY: "pk_test_1" });
  notch = { reference: "trx.1", amount: 5000, currency: "XAF", status: "pending" };
  requests = [];
  settled = [];
  down = false;
  payment = {
    id: paymentId, user_id: "u1", amount: 5000, currency: "XAF", status: "pending",
    provider_session_id: null, checkout_url: null, label: "Starter", email: "a@x.co", name: "Awa",
  };
  session = { status: "PENDING", amount: "5000.00", currency: "XAF", metadata: { payment_id: paymentId } };
});

test("ouvre un paiement au prix de la base, jamais à celui du navigateur", async () => {
  const response = await post({ action: "checkout", product: "starter", amount: 1 });
  expect(await response.json()).toEqual({
    payment_id: paymentId,
    checkout_url: "https://pay.saspay.me/x",
  });
  const call = requests.find((r) => r.path === "/api/v1/checkout-sessions/");
  expect(call.headers.Authorization).toBe("Bearer sk_test");
  expect(call.data).toMatchObject({
    amount: "5000.00",
    currency: "XAF",
    return_url: `https://ulb.test/payment?id=${paymentId}`,
    metadata: { payment_id: paymentId },
  });
});

test("refuse un visiteur et transmet les refus de la base", async () => {
  expect((await post({ action: "checkout", product: "pro" }, {})).status).toBe(401);
  expect((await post({ action: "checkout", product: "pro" }, { Authorization: "Bearer x" })).status).toBe(401);
  const refused = await post({ action: "checkout", product: "gold" });
  expect([refused.status, await refused.json()]).toEqual([400, { error: "Produit inconnu." }]);
  expect(requests.some((r) => r.url.includes("saspay.me"))).toBe(false);
});

test("reprend une page de paiement encore ouverte, en crée une autre si elle a expiré", async () => {
  Object.assign(payment, { provider_session_id: "s1", checkout_url: "https://pay.saspay.me/old" });
  expect((await (await post({ action: "checkout", product: "starter" })).json()).checkout_url).toBe(
    "https://pay.saspay.me/old",
  );
  session.status = "EXPIRED";
  expect((await (await post({ action: "checkout", product: "starter" })).json()).checkout_url).toBe(
    "https://pay.saspay.me/x",
  );
  expect(settled).toEqual([{ payment: paymentId, outcome: "failed" }]);
});

test("le retour sur le site ne valide rien tant que SasPay n'a pas confirmé", async () => {
  payment.provider_session_id = "s1";
  const check = async () => (await post({ action: "status", payment_id: paymentId })).json();
  expect(await check()).toEqual({ status: "pending" });
  expect(settled).toEqual([]);
  session.status = "PAID";
  expect(await check()).toEqual({ status: "paid" });
  expect(settled).toEqual([
    { payment: paymentId, outcome: "paid", paid_amount: 5000, paid_currency: "XAF", reference: "REF1" },
  ]);
  // La lecture est limitée aux paiements de la personne connectée.
  expect(requests.find((r) => r.path.startsWith("/rest/v1/payments")).path).toContain("user_id=eq.u1");
});

test("refuse la session payée d'un autre achat et un identifiant piégé", async () => {
  payment.provider_session_id = "s1";
  session = { ...session, status: "PAID", metadata: { payment_id: "autre" } };
  expect((await post({ action: "status", payment_id: paymentId })).status).toBe(502);
  expect((await post({ action: "status", payment_id: "x&user_id=neq.u1" })).status).toBe(404);
  expect(settled).toEqual([]);
});

test("le webhook exige une signature valide et récente", async () => {
  payment.provider_session_id = "s1";
  session.status = "PAID";
  expect((await webhook("transaction.success", { secret: "faux" })).status).toBe(401);
  expect((await webhook("transaction.success", { tamper: " " })).status).toBe(401);
  expect((await webhook("transaction.success", { age: 400 })).status).toBe(401);
  expect((await post("{}", { "X-Webhook-Signature": "a".repeat(64) })).status).toBe(401);
  expect(settled).toEqual([]);
  expect((await webhook("transaction.success")).status).toBe(200);
  expect(settled).toHaveLength(1);
});

test("un webhook signé ne suffit pas : SasPay est interrogé, et réessaie en cas de panne", async () => {
  payment.provider_session_id = "s1";
  expect((await webhook("transaction.success")).status).toBe(200);
  expect(settled).toEqual([]);
  down = true;
  expect((await webhook("transaction.success")).status).toBe(500);
});

test("une panne donne un message neutre, sans détail technique", async () => {
  down = true;
  const response = await post({ action: "checkout", product: "starter" });
  expect(response.status).toBe(502);
  expect(JSON.stringify(await response.json())).not.toMatch(/sk_test|panne|SasPay \(/);
});

// ---------------------------------------------------------------- Notch Pay (tests)

const useNotch = (reference = "notchpay:trx.1") => {
  env.PAYMENT_PROVIDER = "notchpay";
  payment.provider_session_id = reference;
};
const check = async () => (await post({ action: "status", payment_id: paymentId })).json();
const notchHook = (secret = "hsk_test_1", event = { type: "payment.complete" }) => {
  const body = JSON.stringify(event);
  return post(body, { "X-Notch-Signature": createHmac("sha256", secret).update(body).digest("hex") });
};

test("Notch Pay : ouvre la page de test au prix de la base et garde la référence", async () => {
  useNotch(null);
  expect(await (await post({ action: "checkout", product: "starter", amount: 1 })).json()).toEqual({
    payment_id: paymentId,
    checkout_url: "https://pay.notchpay.co/trx.1",
  });
  const call = requests.find((r) => r.url === "https://api.notchpay.co/payments");
  expect(call.headers.Authorization).toBe("pk_test_1");
  expect(call.data).toMatchObject({
    amount: 5000,
    currency: "XAF",
    customer: { name: "Awa", email: "a@x.co" },
    callback: `https://ulb.test/payment?id=${paymentId}`,
  });
  expect(call.data.reference).toMatch(new RegExp(`^${paymentId}-`));
  expect(requests.find((r) => r.path.endsWith("attach_checkout")).data.session_id).toBe("notchpay:trx.1");
  expect(requests.some((r) => r.url.includes("saspay"))).toBe(false);
});

test("Notch Pay : seul un statut « complete » valide l'achat", async () => {
  useNotch();
  for (const status of ["pending", "processing"]) {
    notch.status = status;
    expect(await check()).toEqual({ status: "pending" });
  }
  expect(settled).toEqual([]);
  for (const status of ["failed", "canceled", "expired"]) {
    notch.status = status;
    expect(await check()).toEqual({ status: "failed" });
  }
  settled = [];
  notch.status = "complete";
  expect(await check()).toEqual({ status: "paid" });
  expect(settled).toEqual([
    { payment: paymentId, outcome: "paid", paid_amount: 5000, paid_currency: "XAF", reference: "notchpay:trx.1" },
  ]);
  settled = [];
  notch.reference = "trx.autre";
  expect((await post({ action: "status", payment_id: paymentId })).status).toBe(502);
  expect(settled).toEqual([]);
});

test("Notch Pay : une clé réelle est refusée, et un réglage absent bloque le paiement", async () => {
  useNotch(null);
  env.NOTCHPAY_PUBLIC_KEY = "pk.reelle";
  expect((await post({ action: "checkout", product: "starter" })).status).toBe(502);
  for (const value of ["", "autre"]) {
    env.PAYMENT_PROVIDER = value;
    expect((await post({ action: "checkout", product: "starter" })).status).toBe(502);
  }
  expect(requests.some((r) => /notchpay|saspay/.test(r.url))).toBe(false);
});

test("Notch Pay : webhook signé et vérifié", async () => {
  useNotch();
  notch.status = "complete";
  expect((await notchHook("faux")).status).toBe(401);
  expect((await webhook("transaction.success")).status).toBe(401);
  await notchHook("hsk_test_1", { type: "payment.failed" });
  expect(settled).toEqual([]);
  expect((await notchHook()).status).toBe(200);
  expect(settled).toHaveLength(1);
});

test("en production, un achat de test ne peut plus être validé", async () => {
  useNotch();
  notch.status = "complete";
  env.PAYMENT_PROVIDER = "saspay";
  expect((await notchHook()).status).toBe(401);
  expect((await webhook("transaction.success")).status).toBe(200);
  expect(settled).toEqual([]);
  expect(await check()).toEqual({ status: "failed" });
  // L'ancienne page de test est abandonnée au profit d'une vraie page SasPay.
  const { checkout_url } = await (await post({ action: "checkout", product: "starter" })).json();
  expect(checkout_url).toBe("https://pay.saspay.me/x");
  expect(settled.every((s) => s.outcome === "failed")).toBe(true);
  expect(requests.some((r) => r.url.includes("notchpay"))).toBe(false);
});
