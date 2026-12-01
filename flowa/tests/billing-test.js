// Tests du module de paiement (sans réseau, sans clé réelle, aucun paiement).
const crypto = require("crypto"), path = require("path");
const API = process.argv[2];
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("ok  ", m); } else { fail++; console.log("FAIL", m); process.exitCode = 1; } };
const fresh = (p) => { delete require.cache[require.resolve(path.join(API, p))]; delete require.cache[require.resolve(path.join(API, "_billing.js"))]; return require(path.join(API, p)); };
const mockRes = () => { const r = { code: 0, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = (k, v) => (r.headers[k] = v); return r; };
const sign = (payload, secret, ts = Math.floor(Date.now() / 1000)) => `t=${ts},v1=${crypto.createHmac("sha256", secret).update(`${ts}.${payload}`).digest("hex")}`;

(async () => {
  for (const k of ["PAYMENTS_ENABLED", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "SUPABASE_SERVICE_ROLE_KEY"]) delete process.env[k];
  const B = fresh("_billing.js");
  // signatures
  const secret = "whsec_test", body = JSON.stringify({ type: "x" });
  ok(B.verifyStripeSignature(body, sign(body, secret), secret), "signature Stripe valide acceptée");
  ok(!B.verifyStripeSignature(body, sign(body, "autre"), secret), "signature avec un mauvais secret refusée");
  ok(!B.verifyStripeSignature(body + " ", sign(body, secret), secret), "contenu modifié refusé");
  ok(!B.verifyStripeSignature(body, sign(body, secret, Math.floor(Date.now() / 1000) - 3600), secret), "signature trop ancienne refusée (rejeu)");
  ok(!B.verifyStripeSignature(body, "", secret), "absence de signature refusée");

  // paiements désactivés par défaut
  let res = mockRes(); await fresh("billing/checkout.js")({ method: "POST", headers: {}, body: { plan: "pro", workspace_id: "w" } }, res);
  ok(res.code === 503 && res.body.error === "payments_disabled", "checkout désactivé par défaut (aucun paiement possible)");
  res = mockRes(); fresh("config.js")({}, res);
  ok(res.body.paymentsEnabled === false, "config publique : paymentsEnabled = false");
  process.env.PAYMENTS_ENABLED = "true"; // activé mais sans clé Stripe : toujours bloqué
  res = mockRes(); await fresh("billing/checkout.js")({ method: "POST", headers: {}, body: { plan: "pro", workspace_id: "w" } }, res);
  ok(res.code === 503, "PAYMENTS_ENABLED sans clé Stripe : toujours bloqué");

  // checkout avec configuration simulée
  Object.assign(process.env, { STRIPE_SECRET_KEY: "sk_test_x", STRIPE_PRICE_PRO: "price_pro", SUPABASE_SERVICE_ROLE_KEY: "srv", SUPABASE_ANON_KEY: "anon" });
  const calls = [];
  global.fetch = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.includes("/auth/v1/user")) return init.headers.authorization === "Bearer good" ? { ok: true, json: async () => ({ id: "u1", email: "pro@x.io" }) } : { ok: false, json: async () => ({}) };
    if (url.includes("/rest/v1/flowa_members")) return { ok: true, text: async () => JSON.stringify(url.includes("user_id=eq.u1") ? [{ role: "owner" }] : []) };
    if (url.includes("api.stripe.com/v1/checkout/sessions")) return { ok: true, json: async () => ({ url: "https://checkout.stripe.com/c/test" }) };
    if (url.includes("/rest/v1/flowa_subscriptions")) return { ok: true, text: async () => "[]" };
    throw new Error("unexpected " + url);
  };
  const co = fresh("billing/checkout.js");
  res = mockRes(); await co({ method: "POST", headers: { host: "flowa.test" }, body: { plan: "pro", workspace_id: "w1" } }, res);
  ok(res.code === 401, "checkout refusé sans session");
  res = mockRes(); await co({ method: "POST", headers: { host: "flowa.test", authorization: "Bearer good" }, body: { plan: "gold", workspace_id: "w1" } }, res);
  ok(res.code === 400, "formule inconnue refusée");
  res = mockRes(); await co({ method: "POST", headers: { host: "flowa.test", authorization: "Bearer good" }, body: { plan: "studio", workspace_id: "w1" } }, res);
  ok(res.code === 503 && res.body.error === "price_not_configured", "prix Stripe non configuré : refusé");
  res = mockRes(); await co({ method: "POST", headers: { host: "flowa.test", authorization: "Bearer good" }, body: { plan: "pro", workspace_id: "w1" } }, res);
  const st = calls.find((c) => c.url.includes("checkout/sessions"));
  ok(res.code === 200 && res.body.url.startsWith("https://checkout.stripe.com"), "session Checkout créée pour un propriétaire");
  ok(st && st.init.body.get("mode") === "subscription" && st.init.body.get("line_items[0][price]") === "price_pro" && st.init.body.get("metadata[workspace_id]") === "w1", "paramètres Stripe corrects (abonnement, prix, établissement)");

  // webhook
  process.env.STRIPE_WEBHOOK_SECRET = secret; calls.length = 0;
  const wh = fresh("billing/webhook.js");
  const ev = JSON.stringify({ type: "checkout.session.completed", data: { object: { client_reference_id: "w1", subscription: "sub_1", metadata: { plan: "pro", workspace_id: "w1" } } } });
  res = mockRes(); await wh({ method: "POST", headers: { "stripe-signature": sign(ev, "faux") }, body: ev }, res);
  ok(res.code === 400 && calls.length === 0, "webhook falsifié refusé, base non modifiée");
  res = mockRes(); await wh({ method: "POST", headers: { "stripe-signature": sign(ev, secret) }, body: ev }, res);
  const patch = calls.find((c) => c.url.includes("flowa_subscriptions"));
  ok(res.code === 200 && res.body.result === "activated" && JSON.parse(patch.init.body).status === "active" && patch.init.headers.authorization === "Bearer srv", "paiement confirmé → abonnement activé (service_role)");
  const del = JSON.stringify({ type: "customer.subscription.deleted", data: { object: { id: "sub_1", status: "canceled", current_period_end: 1800000000, metadata: { workspace_id: "w1", plan: "pro" } } } });
  calls.length = 0; res = mockRes(); await wh({ method: "POST", headers: { "stripe-signature": sign(del, secret) }, body: del }, res);
  ok(JSON.parse(calls[0].init.body).status === "canceled", "résiliation Stripe → abonnement résilié");
  const pd = JSON.stringify({ type: "customer.subscription.updated", data: { object: { id: "sub_1", status: "past_due", metadata: { workspace_id: "w1" } } } });
  calls.length = 0; res = mockRes(); await wh({ method: "POST", headers: { "stripe-signature": sign(pd, secret) }, body: pd }, res);
  ok(JSON.parse(calls[0].init.body).status === "past_due", "impayé → statut paiement en retard");
  console.log(`\n${pass} passed, ${fail} failed`);
})();
