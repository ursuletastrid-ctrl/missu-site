// Webhook Stripe : seule voie qui peut passer un abonnement en "active" (clé service_role, côté serveur).
// À déclarer dans Stripe : https://<domaine>/api/billing/webhook — événements checkout.session.completed,
// customer.subscription.updated, customer.subscription.deleted. Secret : STRIPE_WEBHOOK_SECRET.
const B = require("../_billing");

const STATUS = { active: "active", trialing: "active", past_due: "past_due", unpaid: "past_due", incomplete: "past_due", canceled: "canceled", incomplete_expired: "canceled", paused: "canceled" };
const day = (unix) => (unix ? new Date(unix * 1000).toISOString().slice(0, 10) : null);

async function handle(event) {
  const o = event.data && event.data.object || {};
  if (event.type === "checkout.session.completed") {
    const ws = o.client_reference_id || (o.metadata || {}).workspace_id, plan = (o.metadata || {}).plan;
    if (!ws || !B.PLANS.includes(plan)) return "ignored";
    await B.sbAdmin(`flowa_subscriptions?workspace_id=eq.${encodeURIComponent(ws)}`, { method: "PATCH", body: JSON.stringify({ plan, status: "active", provider: "stripe", provider_ref: o.subscription || o.id }) });
    return "activated";
  }
  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const ws = (o.metadata || {}).workspace_id; if (!ws) return "ignored";
    const patch = { status: event.type.endsWith("deleted") ? "canceled" : (STATUS[o.status] || "past_due"), current_period_end: day(o.current_period_end), provider: "stripe", provider_ref: o.id };
    const plan = (o.metadata || {}).plan; if (B.PLANS.includes(plan)) patch.plan = plan;
    await B.sbAdmin(`flowa_subscriptions?workspace_id=eq.${encodeURIComponent(ws)}`, { method: "PATCH", body: JSON.stringify(patch) });
    return "updated";
  }
  return "ignored";
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  const raw = typeof req.body === "string" ? req.body : await B.readRaw(req);
  if (!B.verifyStripeSignature(raw, req.headers["stripe-signature"], B.env("STRIPE_WEBHOOK_SECRET"))) return res.status(400).json({ error: "bad_signature" });
  try { const result = await handle(JSON.parse(raw)); return res.status(200).json({ received: true, result }); }
  catch (e) { return res.status(500).json({ error: "webhook_failed" }); }
};
module.exports.config = { api: { bodyParser: false } };
module.exports.handle = handle;
