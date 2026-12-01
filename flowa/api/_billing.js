// Outils partagés du paiement (fichier préfixé "_" : pas exposé comme route par Vercel).
// SÉCURITÉ / COÛTS : tant que PAYMENTS_ENABLED !== "true", aucune session de paiement ne peut être créée.
const crypto = require("crypto");

const PLANS = ["starter", "pro", "studio"];
const env = (k) => process.env[k] || "";
const paymentsEnabled = () => env("PAYMENTS_ENABLED") === "true" && !!env("STRIPE_SECRET_KEY");
const supabaseUrl = () => env("SUPABASE_URL") || "https://xyvhlbrdqezepmxyqbui.supabase.co";

// Vérifie la signature d'un webhook Stripe (en-tête Stripe-Signature) sans dépendance externe.
function verifyStripeSignature(payload, header, secret, toleranceSec = 300, nowSec = Math.floor(Date.now() / 1000)) {
  if (!header || !secret) return false;
  const parts = {}; String(header).split(",").forEach((kv) => { const [k, v] = kv.split("="); (parts[k] = parts[k] || []).push(v); });
  const ts = Number((parts.t || [])[0]); if (!ts || Math.abs(nowSec - ts) > toleranceSec) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${ts}.${payload}`, "utf8").digest("hex");
  return (parts.v1 || []).some((sig) => { try { return crypto.timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex")); } catch { return false; } });
}

// Appels REST Supabase avec la clé service_role (côté serveur uniquement)
async function sbAdmin(path, init = {}) {
  const key = env("SUPABASE_SERVICE_ROLE_KEY"); if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY manquante");
  const r = await fetch(`${supabaseUrl()}/rest/v1/${path}`, { ...init, headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", prefer: "return=representation", ...(init.headers || {}) } });
  const txt = await r.text(); const data = txt ? JSON.parse(txt) : null;
  if (!r.ok) throw new Error(`supabase ${r.status}: ${txt}`); return data;
}
// Identifie l'utilisateur à partir de son jeton de session Supabase
async function userFromToken(token) {
  if (!token) return null;
  const r = await fetch(`${supabaseUrl()}/auth/v1/user`, { headers: { apikey: env("SUPABASE_ANON_KEY"), authorization: `Bearer ${token}` } });
  return r.ok ? r.json() : null;
}
async function stripe(path, params) {
  const body = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => v != null && body.append(k, String(v)));
  const r = await fetch(`https://api.stripe.com/v1/${path}`, { method: "POST", headers: { authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`, "content-type": "application/x-www-form-urlencoded" }, body });
  const j = await r.json(); if (!r.ok) throw new Error(j.error && j.error.message || "stripe error"); return j;
}
const readRaw = (req) => new Promise((resolve, reject) => { let d = ""; req.setEncoding("utf8"); req.on("data", (c) => (d += c)); req.on("end", () => resolve(d)); req.on("error", reject); });
const readJson = async (req) => { if (req.body && typeof req.body === "object") return req.body; try { return JSON.parse(await readRaw(req) || "{}"); } catch { return {}; } };

module.exports = { PLANS, env, paymentsEnabled, verifyStripeSignature, sbAdmin, userFromToken, stripe, readRaw, readJson };
