// /api/zaleo-pay — passerelle SumUp de MYU pour les réservations faites sur ZALEO (zaleo.app/r/myu).
//
// POST { action:"open", ref, until, back, hook } : ouvre la page de paiement de l'acompte. Le montant n'est JAMAIS
//      pris dans la requête : il est relu chez ZALEO à partir de la réservation (ref).
// GET  ?ref=&checkout=   : état réel du paiement, relu chez SumUp.
// POST { action:"close", ref, checkout } : ferme une page de paiement expirée. Refusé tant que le délai court.
// Aucun remboursement ni accès aux autres paiements : la référence doit être celle de la réservation ZALEO.
const B = require("./_booking");

const ZALEO = process.env.ZALEO_ORIGIN || "https://zaleo.app";
const API = process.env.MYU_SUMUP_API || "https://api.sumup.com";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REF = (id) => `zaleo-${id}`;

async function sumup(path, init = {}) {
  const key = process.env.SUMUP_API_KEY;
  if (!key) throw B.httpError(500, "Paiement non configuré.");
  return fetch(`${API}/v0.1/checkouts${path}`, { ...init, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(12000) });
}
async function read(ref, checkout) {
  const co = await B.sumupGetCheckout(checkout);
  if (String(co?.checkout_reference || "") !== REF(ref)) throw B.httpError(404, "Paiement introuvable.");
  const merchant = process.env.SUMUP_MERCHANT_CODE;
  return { co, view: { paid: B.checkoutIsPaid(co), status: co.status, amount: Number(co.amount),
    match: co.currency === "EUR" && (!merchant || String(co.merchant_code || "") === String(merchant)) } };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const body = req.method === "POST" ? B.requestBody(req) : {};
    const src = req.method === "GET" ? req.query || {} : body;
    const ref = String(src.ref || ""), checkout = String(src.checkout || "");
    if (!UUID.test(ref)) return res.status(400).json({ error: "Référence invalide." });
    if (req.method === "GET" || body.action === "close") {
      if (!/^[\w-]{8,100}$/.test(checkout)) return res.status(400).json({ error: "Paiement invalide." });
      let { co, view } = await read(ref, checkout);
      if (req.method === "GET" || view.paid) return res.status(200).json({ ...view, closed: false });
      if (co.valid_until && new Date(co.valid_until).getTime() > Date.now() && !["FAILED", "EXPIRED"].includes(co.status)) return res.status(200).json({ ...view, closed: false });
      const deactivated = await B.sumupDeactivate(checkout);
      view = (await read(ref, checkout).catch(() => ({ view }))).view; // un paiement a pu aboutir juste avant la fermeture
      return res.status(200).json({ ...view, closed: !view.paid && (deactivated || ["FAILED", "EXPIRED"].includes(view.status)) });
    }
    if (body.action !== "open") return res.status(400).json({ error: "Action inconnue." });
    const merchant = process.env.SUMUP_MERCHANT_CODE;
    if (!merchant) throw B.httpError(500, "Paiement non configuré.");
    const r = await fetch(`${ZALEO}/api/deposit?quote=${ref}`, { signal: AbortSignal.timeout(12000) });
    const quote = r.ok ? await r.json() : null;
    if (!quote || quote.id !== ref || quote.slug !== "myu" || !quote.payable || quote.currency !== "EUR" || !(quote.amount > 0)) return res.status(409).json({ error: "Réservation non payable." });
    const until = new Date(Math.min(new Date(body.until).getTime() || Infinity, Date.now() + 30 * 60000)).toISOString();
    const when = new Intl.DateTimeFormat("fr-FR", { timeZone: "America/Martinique", dateStyle: "short", timeStyle: "short" }).format(new Date(quote.starts_at));
    const c = await sumup("", { method: "POST", body: JSON.stringify({
      checkout_reference: REF(ref), amount: quote.amount, currency: "EUR", merchant_code: merchant,
      description: `Réservation MYU — ${String(quote.service || "Prestation").slice(0, 80)} — ${when}`,
      valid_until: until, redirect_url: `${ZALEO}/r/myu?acompte=${ref}`, return_url: `${ZALEO}/api/deposit?hook=${ref}`,
      hosted_checkout: { enabled: true },
    }) });
    const j = await c.json().catch(() => null);
    if (!c.ok || !j?.id || !j.hosted_checkout_url) throw new Error(`SumUp ${c.status} ${j?.error_code || j?.message || ""}`);
    return res.status(200).json({ checkout: j.id, url: j.hosted_checkout_url });
  } catch (e) {
    if (!e.status || e.status >= 500) console.error("[zaleo-pay]", e.message);
    return res.status(e.status || 502).json({ error: e.status && e.status < 500 ? e.message : "Paiement momentanément indisponible." });
  }
};
