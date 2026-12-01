// Crée une session Stripe Checkout pour l'abonnement d'un établissement.
// Désactivé par défaut (PAYMENTS_ENABLED). Prix : STRIPE_PRICE_STARTER / _PRO / _STUDIO (identifiants price_… Stripe).
const B = require("../_billing");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  if (!B.paymentsEnabled()) return res.status(503).json({ error: "payments_disabled" });
  try {
    const { plan, workspace_id } = await B.readJson(req);
    if (!B.PLANS.includes(plan) || !workspace_id) return res.status(400).json({ error: "bad_request" });
    const price = B.env("STRIPE_PRICE_" + plan.toUpperCase()); if (!price) return res.status(503).json({ error: "price_not_configured" });
    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const user = await B.userFromToken(token); if (!user || !user.id) return res.status(401).json({ error: "unauthenticated" });
    const member = await B.sbAdmin(`flowa_members?workspace_id=eq.${encodeURIComponent(workspace_id)}&user_id=eq.${encodeURIComponent(user.id)}&select=role`);
    if (!member.length || !["owner", "admin"].includes(member[0].role)) return res.status(403).json({ error: "forbidden" });
    const origin = B.env("PUBLIC_URL") || `https://${req.headers.host}`;
    const session = await B.stripe("checkout/sessions", {
      mode: "subscription", "line_items[0][price]": price, "line_items[0][quantity]": 1,
      success_url: `${origin}/app?checkout=success`, cancel_url: `${origin}/app?checkout=cancel`,
      client_reference_id: workspace_id, customer_email: user.email, allow_promotion_codes: "true",
      "metadata[workspace_id]": workspace_id, "metadata[plan]": plan,
      "subscription_data[metadata][workspace_id]": workspace_id, "subscription_data[metadata][plan]": plan,
    });
    return res.status(200).json({ url: session.url });
  } catch (e) { return res.status(500).json({ error: "checkout_failed", detail: String(e.message || e).slice(0, 200) }); }
};
