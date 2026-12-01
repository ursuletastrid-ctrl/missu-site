// Renvoie au navigateur la configuration Supabase publique.
// La clé "anon" (publique) est lue depuis la variable d'environnement Vercel
// SUPABASE_ANON_KEY. Sans elle, l'application fonctionne en mode démo
// (données enregistrées uniquement sur l'appareil).
// Ne jamais mettre ici la clé service_role.
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    supabaseUrl: process.env.SUPABASE_URL || "https://xyvhlbrdqezepmxyqbui.supabase.co",
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || null,
    subscriptionPrice: 19,
    currency: "EUR",
  });
};
