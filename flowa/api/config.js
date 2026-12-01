// Configuration publique transmise au navigateur.
// SUPABASE_ANON_KEY (clé publique "anon") se règle dans Vercel > Settings > Environment Variables.
// Sans elle, FLOWA fonctionne en mode démo (données stockées sur l'appareil).
// Ne jamais exposer ici la clé service_role ni la clé secrète Stripe.
const { paymentsEnabled } = require("./_billing");
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    brand: "FLOWA",
    supabaseUrl: process.env.SUPABASE_URL || "https://xyvhlbrdqezepmxyqbui.supabase.co",
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || null,
    paymentsEnabled: paymentsEnabled(), // faux tant que vous n'avez pas validé et configuré Stripe
  });
};
