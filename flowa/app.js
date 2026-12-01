/* FLOWA — Let your business flow.
   Application de gestion pour entreprises indépendantes (beauté, bien-être, tatouage,
   dermopigmentation, coaching, photo, conseil, services, coworking).
   Vanilla JS sans build. Deux modes de données :
   - Supabase (si /api/config fournit la clé anon) : comptes, espaces de travail, RLS par membre ;
   - Démo : données stockées dans le navigateur de l'appareil. */
(() => {
"use strict";
const BRAND = "FLOWA"; // nom provisoire : un seul endroit à changer

// ---------- catalogue produit ----------
const PLANS = {
  starter: { price: 19, features: ["f_core", "f_deposits", "f_brief", "f_langs"] },
  pro: { price: 49, features: ["f_all_starter", "f_copilot", "f_modules", "f_campaigns", "f_export"] },
  studio: { price: 89, features: ["f_all_pro", "f_team", "f_multi", "f_onboarding"] },
};
const PLAN_RANK = { starter: 1, pro: 2, studio: 3 };
const TRIAL_DAYS = 14;
const MODULES = {
  pmu: { plan: "pro", status: "ready" },       // dermopigmentation PMU / SMP
  copilot: { plan: "pro", status: "ready" },   // analyses avancées du copilote
  team: { plan: "studio", status: "soon" },    // multi-collaborateurs
  booking: { plan: "pro", status: "ready" },  // réservation en ligne publique
  sms: { plan: "starter", status: "soon", addon: true }, // rappels SMS (à l'usage)
  ai: { plan: "pro", status: "soon", addon: true },      // IA générative (API payante)
};
const DEFAULT_HOURS = { 1: [["09:00", "18:00"]], 2: [["09:00", "18:00"]], 3: [["09:00", "18:00"]], 4: [["09:00", "18:00"]], 5: [["09:00", "18:00"]], 6: [["09:00", "13:00"]], 0: [] };
const browserTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris"; } catch { return "Europe/Paris"; } };
const slugify = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "studio";
const SECTORS = ["beauty", "wellness", "tattoo", "pmu", "coaching", "photography", "consulting", "services", "coworking"];
const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "CAD", "XOF", "XAF", "MAD"];
const PMU_TECHNIQUES = ["microblading", "powder_brows", "lips", "eyeliner", "smp", "camouflage", "areola", "removal", "other"];

// ---------- i18n ----------
const I18N = {
  fr: {
    tagline: "Let your business flow.", dashboard: "Accueil", clients: "Clients", services: "Prestations",
    appointments: "Agenda", deposits: "Acomptes", copilot: "Copilote", plans: "Abonnement", settings: "Réglages", more: "Plus",
    hello: "Bonjour", today: "Aujourd'hui", week: "7 prochains jours", revenue_month: "CA réalisé (mois)",
    forecast_month: "Prévision du mois", deposits_month: "Acomptes encaissés (mois)", deposits_pending: "Acomptes à encaisser",
    total_clients: "Clients", next_appts: "Prochains rendez-vous", none_upcoming: "Aucun rendez-vous à venir.", see_all: "Tout voir",
    add: "Ajouter", new_client: "Nouveau client", new_service: "Nouvelle prestation", new_appt: "Nouveau rendez-vous",
    new_deposit: "Nouvel acompte", edit: "Modifier", save: "Enregistrer", cancel: "Annuler", delete: "Supprimer",
    confirm_delete: "Supprimer définitivement cet élément ?", saved: "Enregistré", deleted: "Supprimé", copied: "Copié",
    search: "Rechercher un client…", first_name: "Prénom", last_name: "Nom", phone: "Téléphone", email: "E-mail",
    birthday: "Anniversaire", notes: "Notes", name: "Nom", category: "Catégorie", duration: "Durée (min)",
    price: "Prix", deposit: "Acompte", active: "Active (proposée)", inactive: "Inactive",
    client: "Client", service: "Prestation", date: "Date", time: "Heure", status: "Statut",
    deposit_required: "Acompte demandé", amount: "Montant", method: "Moyen", paid_on: "Payé le",
    appointment: "Rendez-vous", none: "— Aucun —", choose: "— Choisir —",
    st_pending: "En attente", st_confirmed: "Confirmé", st_done: "Réalisé", st_cancelled: "Annulé", st_no_show: "Absent",
    dp_pending: "À encaisser", dp_paid: "Encaissé", dp_refunded: "Remboursé",
    m_cash: "Espèces", m_card: "Carte", m_transfer: "Virement", m_online: "Paiement en ligne", m_other: "Autre",
    empty_clients: "Aucun client pour l'instant.", empty_services: "Aucune prestation. Ajoutez votre carte de services.",
    empty_appts: "Aucun rendez-vous ce jour-là.", empty_deposits: "Aucun acompte enregistré.",
    day: "Jour", upcoming: "À venir", all: "Tous", history: "Historique", no_history: "Pas encore d'historique.",
    record_deposit: "Enregistrer un acompte", deposit_due: "Acompte dû", deposit_ok: "Acompte réglé",
    // modules
    mod_pmu: "Dermopigmentation (PMU / SMP)", mod_copilot: "Copilote avancé", mod_team: "Multi-collaborateurs",
    mod_booking: "Réservation en ligne", mod_sms: "Rappels SMS", mod_ai: "IA générative",
    mod_pmu_d: "Fiches techniques, pigments, consentement, contre-indications et suivi des retouches.",
    mod_copilot_d: "Créneaux sous-exploités, tarifs, fidélisation, prévisions et campagnes.",
    mod_team_d: "Plusieurs agendas et rôles dans un même établissement.",
    mod_booking_d: "Page de réservation publique avec acompte.",
    mod_sms_d: "Rappels automatiques avant rendez-vous (facturé à l'usage).",
    mod_ai_d: "Rédaction et analyses par IA. Nécessite votre accord : service payant à l'usage.",
    soon: "Bientôt", addon: "Option", included_in: "Inclus dans", enabled: "Activé", enable: "Activer", disable: "Désactiver",
    modules: "Modules", locked: "Disponible avec la formule",
    technique: "Technique", pigment: "Pigment(s)", needle: "Aiguille / module", skin_type: "Type de peau",
    contraindications: "Allergies / contre-indications", consent: "Consentement signé", touchup_on: "Retouche prévue le",
    touchups_due: "Retouches à prévoir", no_touchups: "Aucune retouche à prévoir.",
    t_microblading: "Microblading", t_powder_brows: "Sourcils poudrés", t_lips: "Lèvres", t_eyeliner: "Eye-liner",
    t_smp: "SMP (micropigmentation capillaire)", t_camouflage: "Camouflage cicatrices / vergetures", t_areola: "Aréole",
    t_removal: "Détatouage / correction", t_other: "Autre",
    // plans
    plan_starter: "Starter", plan_pro: "Pro", plan_studio: "Studio", per_month: "/ mois", current_plan: "Formule actuelle",
    f_core: "Clients, prestations et agenda illimités", f_deposits: "Suivi des acomptes et du chiffre d'affaires",
    f_brief: "Briefing quotidien du copilote", f_langs: "Français / anglais, multidevise, mobile",
    f_all_starter: "Tout Starter", f_copilot: "Copilote complet : créneaux, tarifs, fidélisation, prévisions",
    f_modules: "Modules métiers (PMU / SMP…)", f_campaigns: "Générateur de campagnes marketing", f_export: "Exports de données",
    f_all_pro: "Tout Pro", f_team: "Multi-collaborateurs (bientôt)", f_multi: "Plusieurs établissements",
    f_onboarding: "Accompagnement à la mise en place",
    sub_trial: "Essai gratuit", sub_active: "Actif", sub_past_due: "Paiement en retard", sub_canceled: "Résilié",
    start_trial: "Démarrer l'essai gratuit de 14 jours", choose_plan: "Choisir", subscribe: "S'abonner", cancel_sub: "Résilier",
    trial_until: "Essai gratuit jusqu'au", days_left: "jours restants", renews_on: "Renouvellement le",
    payment_soon: "Paiement en ligne non activé : aucun prélèvement ne sera effectué. L'abonnement payant s'activera après validation et connexion du prestataire de paiement.",
    addons_title: "Options et modules complémentaires",
    // settings
    language: "Langue", business: "Nom de l'établissement", sector: "Secteur d'activité", currency: "Devise", theme: "Apparence",
    th_auto: "Automatique", th_light: "Clair", th_dark: "Sombre", data_mode: "Stockage des données",
    mode_demo: "Démo — sur cet appareil", mode_live: "En ligne — sécurisé", export: "Exporter mes données (JSON)",
    reset_demo: "Réinitialiser la démo", reset_confirm: "Effacer toutes les données de démo de cet appareil ?",
    logout: "Se déconnecter", login: "Se connecter", signup: "Créer mon compte", password: "Mot de passe",
    have_account: "Déjà un compte ? Se connecter", no_account: "Pas encore de compte ? Essai gratuit 14 jours",
    check_email: "Compte créé. Confirmez votre e-mail puis connectez-vous.", auth_error: "Connexion impossible",
    demo_note: "Mode démo : les données restent sur cet appareil tant que la base en ligne n'est pas activée.",
    required: "Champ obligatoire", min: "min", prev: "Précédent", next: "Suivant", load_error: "Erreur de chargement",
    appts_count: "RDV", quick_actions: "Actions rapides", demo: "Démo", pilot: "Établissement pilote",
    setup_title: "Bienvenue sur FLOWA", setup_sub: "Configurez votre établissement en 20 secondes.", setup_go: "Commencer",
    s_beauty: "Beauté / esthétique", s_wellness: "Bien-être / massage", s_tattoo: "Tatouage", s_pmu: "Dermopigmentation (PMU / SMP)",
    s_coaching: "Coaching", s_photography: "Photographie", s_consulting: "Conseil / consulting", s_services: "Entreprise de services",
    s_coworking: "Espace de coworking",
    // copilot
    briefing: "Briefing du jour", insights: "Analyses et recommandations", campaigns: "Générateur de campagnes",
    b_none_today: "Aucun rendez-vous aujourd'hui : bonne journée pour la prospection et le contenu.",
    b_today: (n, first) => `${n} rendez-vous aujourd'hui, premier à ${first}.`,
    b_deposits: (v) => `Acomptes à encaisser : ${v}.`, b_birthdays: (n) => `${n} anniversaire(s) client cette semaine : un petit message fidélise.`,
    b_touchups: (n) => `${n} retouche(s) à planifier.`, b_forecast: (r, f) => `Ce mois : ${r} réalisés, ${f} prévus au total.`,
    i_slow: (d) => `Le ${d} est votre jour le moins rempli.`, i_slow_tip: "Proposez une offre ciblée ce jour-là (ex. -10 % ou un soin express) pour lisser l'agenda.",
    i_top: (s, p) => `« ${s} » représente ${p} % de votre chiffre d'affaires.`, i_top_tip: "Forte demande : une hausse de 5 à 8 % est généralement bien acceptée. Testez-la sur les nouveaux clients.",
    i_low: (s) => `« ${s} » est rarement réservé.`, i_low_tip: "Associez-le à une prestation phare dans un forfait, ou retirez-le de la carte pour la simplifier.",
    i_noshow: (p) => `Taux d'absence / annulation : ${p} %.`, i_noshow_tip: "Demandez un acompte systématique sur les prestations longues et envoyez un rappel la veille.",
    i_inactive: (n) => `${n} client(s) sans visite depuis plus de 90 jours.`, i_inactive_tip: "Relancez-les avec une campagne de retour (voir générateur ci-dessous).",
    i_avg: (v) => `Panier moyen : ${v}.`, i_avg_tip: "Proposez un soin complémentaire ou un produit après-soin pour l'augmenter.",
    i_empty: "Ajoutez quelques rendez-vous : le copilote affinera ses recommandations avec vos données.",
    occupancy: "Remplissage par jour (8 dernières semaines + 2 à venir)", inactive_list: "Clients à relancer",
    goal: "Objectif", g_slow: "Remplir un jour creux", g_winback: "Faire revenir les clients inactifs", g_promo: "Mettre en avant une prestation", g_loyal: "Remercier et fidéliser",
    channel: "Canal", c_sms: "SMS / WhatsApp", c_insta: "Instagram / Facebook", c_email: "E-mail",
    generate: "Générer", copy: "Copier", ai_soon: "Version actuelle : modèles de textes intelligents générés à partir de vos données. L'IA générative avancée sera activée après votre accord (service payant à l'usage).",
    locked_copilot: "Analyses avancées disponibles avec la formule Pro (incluses pendant l'essai).",
    booking_title: "Réservation en ligne", booking_on: "Accepter les réservations en ligne", booking_link: "Votre lien de réservation",
    booking_slug: "Adresse personnalisée", booking_note: "Message affiché aux clients", hours: "Horaires d'ouverture",
    closed: "Fermé", open_day: "Ouvert", copy_link: "Copier le lien", open_link: "Ouvrir", online: "En ligne",
    b_online: (n) => `${n} nouvelle(s) demande(s) de réservation en ligne à confirmer.`, slug_taken: "Adresse déjà utilisée",
    checkout_ok: "Paiement confirmé : votre abonnement est en cours d'activation.", checkout_cancel: "Paiement annulé : aucun montant n'a été débité.",
    legal: "Mentions et conditions",
  },
  en: {
    tagline: "Let your business flow.", dashboard: "Home", clients: "Clients", services: "Services",
    appointments: "Calendar", deposits: "Deposits", copilot: "Copilot", plans: "Subscription", settings: "Settings", more: "More",
    hello: "Hello", today: "Today", week: "Next 7 days", revenue_month: "Revenue (month)",
    forecast_month: "Month forecast", deposits_month: "Deposits collected (month)", deposits_pending: "Deposits to collect",
    total_clients: "Clients", next_appts: "Upcoming appointments", none_upcoming: "No upcoming appointments.", see_all: "See all",
    add: "Add", new_client: "New client", new_service: "New service", new_appt: "New appointment",
    new_deposit: "New deposit", edit: "Edit", save: "Save", cancel: "Cancel", delete: "Delete",
    confirm_delete: "Permanently delete this item?", saved: "Saved", deleted: "Deleted", copied: "Copied",
    search: "Search clients…", first_name: "First name", last_name: "Last name", phone: "Phone", email: "Email",
    birthday: "Birthday", notes: "Notes", name: "Name", category: "Category", duration: "Duration (min)",
    price: "Price", deposit: "Deposit", active: "Active (offered)", inactive: "Inactive",
    client: "Client", service: "Service", date: "Date", time: "Time", status: "Status",
    deposit_required: "Deposit requested", amount: "Amount", method: "Method", paid_on: "Paid on",
    appointment: "Appointment", none: "— None —", choose: "— Select —",
    st_pending: "Pending", st_confirmed: "Confirmed", st_done: "Completed", st_cancelled: "Cancelled", st_no_show: "No-show",
    dp_pending: "To collect", dp_paid: "Collected", dp_refunded: "Refunded",
    m_cash: "Cash", m_card: "Card", m_transfer: "Bank transfer", m_online: "Online payment", m_other: "Other",
    empty_clients: "No clients yet.", empty_services: "No services yet. Add your service menu.",
    empty_appts: "No appointments on this day.", empty_deposits: "No deposits recorded.",
    day: "Day", upcoming: "Upcoming", all: "All", history: "History", no_history: "No history yet.",
    record_deposit: "Record a deposit", deposit_due: "Deposit due", deposit_ok: "Deposit paid",
    mod_pmu: "Permanent makeup (PMU / SMP)", mod_copilot: "Advanced copilot", mod_team: "Team members",
    mod_booking: "Online booking", mod_sms: "SMS reminders", mod_ai: "Generative AI",
    mod_pmu_d: "Technical records, pigments, consent, contraindications and touch-up tracking.",
    mod_copilot_d: "Underused slots, pricing, retention, forecasts and campaigns.",
    mod_team_d: "Several calendars and roles in one business.",
    mod_booking_d: "Public booking page with deposit.",
    mod_sms_d: "Automatic reminders before appointments (usage-based).",
    mod_ai_d: "AI writing and analysis. Requires your approval: usage-based paid service.",
    soon: "Coming soon", addon: "Add-on", included_in: "Included in", enabled: "Enabled", enable: "Enable", disable: "Disable",
    modules: "Modules", locked: "Available with",
    technique: "Technique", pigment: "Pigment(s)", needle: "Needle / cartridge", skin_type: "Skin type",
    contraindications: "Allergies / contraindications", consent: "Consent signed", touchup_on: "Touch-up planned on",
    touchups_due: "Touch-ups to schedule", no_touchups: "No touch-ups to schedule.",
    t_microblading: "Microblading", t_powder_brows: "Powder brows", t_lips: "Lips", t_eyeliner: "Eyeliner",
    t_smp: "SMP (scalp micropigmentation)", t_camouflage: "Scar / stretch-mark camouflage", t_areola: "Areola",
    t_removal: "Removal / correction", t_other: "Other",
    plan_starter: "Starter", plan_pro: "Pro", plan_studio: "Studio", per_month: "/ month", current_plan: "Current plan",
    f_core: "Unlimited clients, services and calendar", f_deposits: "Deposit and revenue tracking",
    f_brief: "Daily copilot briefing", f_langs: "English / French, multi-currency, mobile",
    f_all_starter: "Everything in Starter", f_copilot: "Full copilot: slots, pricing, retention, forecasts",
    f_modules: "Industry modules (PMU / SMP…)", f_campaigns: "Marketing campaign generator", f_export: "Data exports",
    f_all_pro: "Everything in Pro", f_team: "Team members (coming soon)", f_multi: "Multiple locations",
    f_onboarding: "Guided onboarding",
    sub_trial: "Free trial", sub_active: "Active", sub_past_due: "Payment overdue", sub_canceled: "Cancelled",
    start_trial: "Start 14-day free trial", choose_plan: "Choose", subscribe: "Subscribe", cancel_sub: "Cancel",
    trial_until: "Free trial until", days_left: "days left", renews_on: "Renews on",
    payment_soon: "Online payment not enabled: no charge will be made. Paid subscriptions will activate once approved and the payment provider is connected.",
    addons_title: "Add-ons and extra modules",
    language: "Language", business: "Business name", sector: "Industry", currency: "Currency", theme: "Appearance",
    th_auto: "Automatic", th_light: "Light", th_dark: "Dark", data_mode: "Data storage",
    mode_demo: "Demo — on this device", mode_live: "Online — secure", export: "Export my data (JSON)",
    reset_demo: "Reset demo", reset_confirm: "Erase all demo data from this device?",
    logout: "Sign out", login: "Sign in", signup: "Create my account", password: "Password",
    have_account: "Already have an account? Sign in", no_account: "No account yet? 14-day free trial",
    check_email: "Account created. Confirm your email, then sign in.", auth_error: "Unable to sign in",
    demo_note: "Demo mode: data stays on this device until the online database is enabled.",
    required: "Required field", min: "min", prev: "Previous", next: "Next", load_error: "Loading error",
    appts_count: "appts", quick_actions: "Quick actions", demo: "Demo", pilot: "Pilot business",
    setup_title: "Welcome to FLOWA", setup_sub: "Set up your business in 20 seconds.", setup_go: "Get started",
    s_beauty: "Beauty", s_wellness: "Wellness / massage", s_tattoo: "Tattoo", s_pmu: "Permanent makeup (PMU / SMP)",
    s_coaching: "Coaching", s_photography: "Photography", s_consulting: "Consulting", s_services: "Service business",
    s_coworking: "Coworking space",
    briefing: "Today's briefing", insights: "Insights and recommendations", campaigns: "Campaign generator",
    b_none_today: "No appointments today: a good day for prospecting and content.",
    b_today: (n, first) => `${n} appointment(s) today, first at ${first}.`,
    b_deposits: (v) => `Deposits to collect: ${v}.`, b_birthdays: (n) => `${n} client birthday(s) this week: a short message builds loyalty.`,
    b_touchups: (n) => `${n} touch-up(s) to schedule.`, b_forecast: (r, f) => `This month: ${r} completed, ${f} expected in total.`,
    i_slow: (d) => `${d} is your least booked day.`, i_slow_tip: "Run a targeted offer that day (e.g. -10% or an express treatment) to smooth your calendar.",
    i_top: (s, p) => `“${s}” makes up ${p}% of your revenue.`, i_top_tip: "High demand: a 5–8% price increase is usually well accepted. Test it on new clients.",
    i_low: (s) => `“${s}” is rarely booked.`, i_low_tip: "Bundle it with a best-seller, or remove it to simplify your menu.",
    i_noshow: (p) => `No-show / cancellation rate: ${p}%.`, i_noshow_tip: "Require a deposit on long services and send a reminder the day before.",
    i_inactive: (n) => `${n} client(s) haven't visited in over 90 days.`, i_inactive_tip: "Win them back with a return campaign (see generator below).",
    i_avg: (v) => `Average ticket: ${v}.`, i_avg_tip: "Suggest an add-on treatment or aftercare product to raise it.",
    i_empty: "Add a few appointments: the copilot will refine its recommendations with your data.",
    occupancy: "Bookings per weekday (last 8 weeks + next 2)", inactive_list: "Clients to win back",
    goal: "Goal", g_slow: "Fill a slow day", g_winback: "Win back inactive clients", g_promo: "Promote a service", g_loyal: "Thank and retain",
    channel: "Channel", c_sms: "SMS / WhatsApp", c_insta: "Instagram / Facebook", c_email: "Email",
    generate: "Generate", copy: "Copy", ai_soon: "Current version: smart text templates built from your data. Advanced generative AI will be enabled after your approval (usage-based paid service).",
    locked_copilot: "Advanced insights are available with the Pro plan (included during the trial).",
    booking_title: "Online booking", booking_on: "Accept online bookings", booking_link: "Your booking link",
    booking_slug: "Custom address", booking_note: "Message shown to clients", hours: "Opening hours",
    closed: "Closed", open_day: "Open", copy_link: "Copy link", open_link: "Open", online: "Online",
    b_online: (n) => `${n} new online booking request(s) to confirm.`, slug_taken: "Address already taken",
    checkout_ok: "Payment confirmed: your subscription is being activated.", checkout_cancel: "Payment cancelled: nothing was charged.",
    legal: "Legal & terms",
  },
};
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
let lang = LS.get("flowa:lang", (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en");
const t = (k) => { const d = I18N[lang] || I18N.fr; return d[k] ?? I18N.fr[k] ?? k; };

// ---------- utils ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2));
const num = (v) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : 0; };
const locale = () => (lang === "fr" ? "fr-FR" : "en-GB");
const cur = () => (state.ws && state.ws.currency) || "EUR";
const money = (v, c) => { try { return new Intl.NumberFormat(locale(), { style: "currency", currency: c || cur(), maximumFractionDigits: ["XOF", "XAF"].includes(c || cur()) ? 0 : 2 }).format(num(v)); } catch { return num(v).toFixed(2) + " " + (c || cur()); } };
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fmtDate = (d, o) => new Date(d).toLocaleDateString(locale(), o || { weekday: "short", day: "numeric", month: "short" });
const fmtLong = (d) => fmtDate(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const noon = (s) => new Date(s + "T12:00");
const initials = (c) => ((c?.first_name || "?")[0] + ((c?.last_name || "")[0] || "")).toUpperCase();
const fullName = (c) => c ? [c.first_name, c.last_name].filter(Boolean).join(" ") : "—";
const weekdayName = (i) => new Date(2024, 0, 7 + i).toLocaleDateString(locale(), { weekday: "long" }); // 0 = dimanche

// ---------- stockage ----------
const TABLES = ["clients", "services", "appointments", "deposits", "subscriptions"];
class LocalStore {
  constructor() { this.key = "flowa:demo"; this.data = LS.get(this.key, null); if (!this.data || !this.data.workspace) { this.data = this.seed(); }
    const w = this.data.workspace; if (!w.slug) Object.assign(w, { slug: "demo", booking_enabled: true, timezone: browserTz(), hours: DEFAULT_HOURS, booking_note: "", modules: [...new Set([...(w.modules || []), "booking"])] });
    this.persist(); }
  get live() { return false; }
  seed() {
    const now = new Date(), iso = now.toISOString(), fr = lang === "fr";
    const d = { workspace: { id: uid(), name: "MYU Beauty Studio", sector: "pmu", currency: "EUR", language: lang, modules: ["pmu", "copilot", "booking"], pilot: true, slug: "demo", booking_enabled: true, timezone: browserTz(), hours: DEFAULT_HOURS, booking_note: "" },
      clients: [], services: [], appointments: [], deposits: [], subscriptions: [] };
    const s = (name, category, duration_min, price, deposit) => ({ id: uid(), name, category, duration_min, price, deposit, active: true, created_at: iso });
    d.services.push(s(fr ? "Microblading sourcils" : "Microblading brows", "PMU", 150, 250, 50), s("Candy Lips", "PMU", 150, 280, 50),
      s("SMP", "SMP", 180, 450, 100), s(fr ? "Retouche (6 semaines)" : "Touch-up (6 weeks)", "PMU", 90, 80, 0),
      s(fr ? "Soin LED visage" : "LED facial", fr ? "Soins" : "Skin", 45, 55, 0));
    const c = (first_name, last_name, phone, daysAgoCreated, birthdayOffset) => {
      const b = addDays(now, birthdayOffset ?? 120); return { id: uid(), first_name, last_name, phone, email: "", notes: "", birthday: `1990-${pad(b.getMonth() + 1)}-${pad(b.getDate())}`, extra: {}, created_at: addDays(now, -daysAgoCreated).toISOString() };
    };
    d.clients.push(c("Amandine", "L.", "+596 696 00 00 01", 200, 3), c("Rebecca", "M.", "+596 696 00 00 02", 150), c("Nadia", "P.", "+596 696 00 00 03", 90),
      c("Karl", "D.", "+596 696 00 00 04", 300), c("Inès", "B.", "+596 696 00 00 05", 260), c("Laura", "C.", "+596 696 00 00 06", 60));
    const at = (dayOffset, h, ci, si, status, extra) => {
      const x = startOfDay(now); x.setDate(x.getDate() + dayOffset); x.setHours(h, 0, 0, 0); const sv = d.services[si];
      return { id: uid(), client_id: d.clients[ci].id, service_id: sv.id, starts_at: x.toISOString(), duration_min: sv.duration_min, price: sv.price, deposit_required: sv.deposit, status, notes: "", extra: extra || {}, created_at: iso };
    };
    d.appointments.push(
      at(0, 10, 0, 0, "confirmed", { technique: "microblading" }), at(0, 14, 1, 4, "pending"), at(2, 9, 2, 1, "confirmed", { technique: "lips" }),
      at(5, 11, 3, 2, "pending", { technique: "smp" }),
      at(-5, 10, 1, 4, "done"), at(-12, 15, 2, 4, "done"), at(-20, 10, 0, 4, "no_show"),
      at(-38, 9, 5, 0, "done", { technique: "microblading", touchup_on: ymd(addDays(now, 4)) }),
      at(-120, 10, 3, 2, "done", { technique: "smp" }), at(-150, 14, 4, 1, "done", { technique: "lips" }));
    d.deposits.push({ id: uid(), appointment_id: d.appointments[0].id, client_id: d.clients[0].id, amount: 50, method: "card", status: "paid", paid_on: ymd(now), note: "", created_at: iso });
    d.subscriptions.push({ id: uid(), plan: "pro", status: "trial", trial_ends: ymd(addDays(now, TRIAL_DAYS)), addons: [], created_at: iso });
    return d;
  }
  persist() { LS.set(this.key, this.data); }
  async workspace() { return { ...this.data.workspace }; }
  async saveWorkspace(patch) { Object.assign(this.data.workspace, patch); this.persist(); return { ...this.data.workspace }; }
  async list(tb) { return (this.data[tb] || []).map((r) => JSON.parse(JSON.stringify(r))); }
  async insert(tb, row) { const r = { ...row, id: uid(), created_at: new Date().toISOString() }; this.data[tb].push(r); this.persist(); return r; }
  async update(tb, id, patch) { const r = this.data[tb].find((x) => x.id === id); if (!r) throw new Error("not found"); Object.assign(r, patch); this.persist(); return { ...r }; }
  async remove(tb, id) {
    this.data[tb] = this.data[tb].filter((x) => x.id !== id);
    const nullify = (table, field) => this.data[table].forEach((r) => { if (r[field] === id) r[field] = null; });
    if (tb === "clients") { nullify("appointments", "client_id"); nullify("deposits", "client_id"); }
    if (tb === "services") nullify("appointments", "service_id");
    if (tb === "appointments") nullify("deposits", "appointment_id");
    this.persist();
  }
  reset() { LS.del(this.key); this.data = this.seed(); this.persist(); }
}
class SupaStore {
  constructor(sb) { this.sb = sb; this.wsId = null; }
  get live() { return true; }
  tb(n) { return "flowa_" + n; }
  async workspace() {
    let { data, error } = await this.sb.from("flowa_workspaces").select("*").order("created_at").limit(1);
    if (error) throw error;
    if (!data.length) return null;
    this.wsId = data[0].id; return data[0];
  }
  async createWorkspace(ws) {
    const { data, error } = await this.sb.rpc("flowa_create_workspace", { p_name: ws.name, p_sector: ws.sector, p_currency: ws.currency, p_language: ws.language, p_modules: ws.modules, p_timezone: ws.timezone, p_slug: ws.slug });
    if (error) throw error; const row = Array.isArray(data) ? data[0] : data; this.wsId = row.id; return row;
  }
  async saveWorkspace(patch) { const { data, error } = await this.sb.from("flowa_workspaces").update(patch).eq("id", this.wsId).select().single(); if (error) throw error; return data; }
  async list(n) { const { data, error } = await this.sb.from(this.tb(n)).select("*").eq("workspace_id", this.wsId).order("created_at"); if (error) throw error; return data; }
  async insert(n, row) { const { data, error } = await this.sb.from(this.tb(n)).insert({ ...row, workspace_id: this.wsId }).select().single(); if (error) throw error; return data; }
  async update(n, id, patch) { const { data, error } = await this.sb.from(this.tb(n)).update(patch).eq("id", id).select().single(); if (error) throw error; return data; }
  async remove(n, id) { const { error } = await this.sb.from(this.tb(n)).delete().eq("id", id); if (error) throw error; }
}

// ---------- état ----------
const state = {
  view: LS.get("flowa:view", "dashboard"), store: null, sb: null, user: null, cfg: null, ws: null,
  db: { clients: [], services: [], appointments: [], deposits: [], subscriptions: [] },
  apptDay: ymd(new Date()), apptTab: "day", clientQuery: "", depositFilter: "all", authMode: "login",
  campaign: { goal: "slow", channel: "sms", service: "" },
};
const byId = (tb, id) => state.db[tb].find((r) => r.id === id);
async function reload(tables = TABLES) { await Promise.all(tables.map(async (tb) => { state.db[tb] = await state.store.list(tb); })); }
const hasModule = (m) => (state.ws?.modules || []).includes(m);

// ---------- abonnement / droits ----------
function sub() { return state.db.subscriptions[0] || null; }
function trialDaysLeft(s) { if (!s || s.status !== "trial" || !s.trial_ends) return 0; return Math.max(0, Math.round((startOfDay(noon(s.trial_ends)) - startOfDay(new Date())) / 86400000)); }
function effectivePlan() {
  const s = sub(); if (!s) return "starter";
  if (s.status === "trial") return trialDaysLeft(s) > 0 ? "studio" : "starter";
  if (s.status === "active") return s.plan;
  return "starter";
}
const allowed = (minPlan) => PLAN_RANK[effectivePlan()] >= PLAN_RANK[minPlan];
const moduleUsable = (m) => MODULES[m].status === "ready" && allowed(MODULES[m].plan) && hasModule(m);

// ---------- thème ----------
function applyTheme(th) { if (th === "light" || th === "dark") document.documentElement.dataset.theme = th; else delete document.documentElement.dataset.theme; }
let theme = LS.get("flowa:theme", "auto"); applyTheme(theme);

// ---------- icônes ----------
const ICONS = {
  dashboard: '<path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  appointments: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clients: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.6c1.9.7 3.1 2.5 3.5 5.4"/>',
  services: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  deposits: '<rect x="2.5" y="6" width="19" height="13" rx="3"/><path d="M2.5 10.5h19M6.5 15h4"/>',
  copilot: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  plans: '<path d="M4 8l4 3.5L12 5l4 6.5L20 8l-1.5 11h-13z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3E1F8C"/><stop offset=".55" stop-color="#6D4BD8"/><stop offset="1" stop-color="#B9A4F7"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#lg)"/><path d="M14 38c6-10 12-10 18 0s12 10 18 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M14 26c6-10 12-10 18 0s12 10 18 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="6" stroke-linecap="round"/></svg>`;
const NAV = ["dashboard", "appointments", "clients", "services", "deposits", "copilot", "plans", "settings"];
const NAV_MOBILE = ["dashboard", "appointments", "clients", "copilot", "more"];

// ---------- rendu ----------
const $app = document.getElementById("app");
function shell(content) {
  const live = state.store.live;
  const darkNow = document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
  return `
  <header class="top"><div class="top-in">
    <a class="logo" href="/" aria-label="${BRAND}">${LOGO}<b>flowa</b></a>
    <span class="ws">· ${esc(state.ws?.name || "")}</span>
    <div class="sp"></div>
    <span class="chip ${live ? "live" : ""}" title="${esc(t("data_mode"))}">${live ? "● Live" : t("demo")}</span>
    <button class="icon-btn" data-action="theme" aria-label="${esc(t("theme"))}">${icon(darkNow ? "sun" : "moon")}</button>
    <button class="icon-btn" data-action="lang" aria-label="${esc(t("language"))}">${lang === "fr" ? "EN" : "FR"}</button>
  </div></header>
  <div class="shell">
    <aside class="side">${NAV.map((v) => `<button class="${state.view === v ? "on" : ""}" data-nav="${v}">${icon(v)}<span>${t(v)}</span></button>`).join("")}</aside>
    <main id="main">${content}</main>
  </div>
  <nav class="bottom">${NAV_MOBILE.map((v) => {
    const on = state.view === v || (v === "more" && ["services", "deposits", "plans", "settings"].includes(state.view));
    return `<button class="${on ? "on" : ""}" ${v === "more" ? 'data-action="more"' : `data-nav="${v}"`}>${icon(v)}<span>${t(v)}</span></button>`;
  }).join("")}</nav>`;
}
const head = (eyebrow, title, btn) => `<div class="section-head"><div><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1></div>${btn || ""}</div>`;
const badge = (cls, label) => `<span class="badge b-${esc(cls)}">${esc(label)}</span>`;
const depositsFor = (apptId) => state.db.deposits.filter((d) => d.appointment_id === apptId);
const depositPaid = (a) => depositsFor(a.id).filter((d) => d.status === "paid").reduce((s, d) => s + num(d.amount), 0);
const isActive = (a) => !["cancelled", "no_show"].includes(a.status);

function apptRow(a, showDate) {
  const c = byId("clients", a.client_id), s = byId("services", a.service_id), d = new Date(a.starts_at);
  const need = num(a.deposit_required), paid = depositPaid(a);
  const dep = need > 0 && isActive(a) && a.status !== "done"
    ? (paid >= need ? `<div class="small" style="color:var(--ok)">${t("deposit_ok")}</div>` : `<div class="small" style="color:var(--warn)">${t("deposit_due")} ${money(need - paid)}</div>`) : "";
  return `<button class="row" data-edit="appointments" data-id="${a.id}">
    <div class="time">${hm(d)}</div>
    <div class="main"><div class="t">${esc(fullName(c))}${a.extra && a.extra.source === "online" ? ` <span class="chip" style="padding:2px 8px">${t("online")}</span>` : ""}</div><div class="s">${showDate ? esc(fmtDate(d)) + " · " : ""}${esc(s ? s.name : "—")} · ${a.duration_min} ${t("min")}</div></div>
    <div class="r">${badge(a.status, t("st_" + a.status))}<div style="margin-top:4px;font-weight:600">${money(a.price)}</div>${dep}</div></button>`;
}

// ---------- métriques (partagées accueil / copilote) ----------
function metrics() {
  const now = new Date(), today = ymd(now), sod = startOfDay(now);
  const ms = new Date(now.getFullYear(), now.getMonth(), 1), me = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const A = state.db.appointments, D = state.db.deposits;
  const inMonth = (a) => { const d = new Date(a.starts_at); return d >= ms && d < me; };
  const todays = A.filter((a) => isActive(a) && ymd(new Date(a.starts_at)) === today).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const week = A.filter((a) => { const d = new Date(a.starts_at); return isActive(a) && d >= sod && d < addDays(sod, 7); });
  const revenue = A.filter((a) => a.status === "done" && inMonth(a)).reduce((s, a) => s + num(a.price), 0);
  const booked = A.filter((a) => ["pending", "confirmed"].includes(a.status) && inMonth(a) && new Date(a.starts_at) >= sod).reduce((s, a) => s + num(a.price), 0);
  const depMonth = D.filter((d) => d.status === "paid" && d.paid_on && noon(d.paid_on) >= ms && noon(d.paid_on) < me).reduce((s, d) => s + num(d.amount), 0);
  const depPending = D.filter((d) => d.status === "pending").reduce((s, d) => s + num(d.amount), 0);
  const upcoming = A.filter((a) => isActive(a) && a.status !== "done" && new Date(a.starts_at) >= sod).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const touchups = A.filter((a) => a.extra && a.extra.touchup_on && noon(a.extra.touchup_on) <= addDays(sod, 21))
    .filter((a) => !A.some((b) => b.client_id === a.client_id && new Date(b.starts_at) > new Date(a.starts_at) && isActive(b) && b.id !== a.id))
    .sort((a, b) => a.extra.touchup_on.localeCompare(b.extra.touchup_on));
  const birthdays = state.db.clients.filter((c) => { if (!c.birthday) return false; const [, m, d] = c.birthday.split("-").map(Number); for (let i = 0; i < 7; i++) { const x = addDays(sod, i); if (x.getMonth() + 1 === m && x.getDate() === d) return true; } return false; });
  return { todays, week, revenue, booked, forecast: revenue + booked, depMonth, depPending, upcoming, touchups, birthdays };
}

function viewDashboard() {
  const m = metrics();
  const k = (l, v) => `<div class="card kpi"><div class="l">${esc(l)}</div><div class="v">${v}</div></div>`;
  const s = sub(), left = trialDaysLeft(s);
  const brief = briefingLines(m).slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join("");
  return `<div class="card hero" style="margin-bottom:16px">
      <div class="small" style="opacity:.85">${esc(fmtLong(new Date()))}${state.ws?.pilot ? " · " + t("pilot") : ""}</div>
      <h1 style="margin:4px 0 8px;color:#fff">${t("hello")} 👋</h1>
      <ul style="margin:0;padding-left:18px;line-height:1.6">${brief}</ul>
      <div class="toolbar" style="margin:14px 0 0"><button class="btn" style="background:#fff;color:#3E1F8C" data-new="appointments">+ ${t("new_appt")}</button><button class="btn ghost" style="color:#fff;border-color:rgba(255,255,255,.5)" data-nav="copilot">${t("copilot")} →</button></div>
    </div>
    ${s && s.status === "trial" ? `<p class="notice" style="margin:0 0 16px">${t("sub_trial")} · ${left} ${t("days_left")} — <a href="#" data-nav="plans">${t("plans")}</a></p>` : ""}
    <div class="grid kpis">${k(t("today"), m.todays.length)}${k(t("week"), m.week.length)}${k(t("total_clients"), state.db.clients.length)}${k(t("revenue_month"), money(m.revenue))}${k(t("forecast_month"), money(m.forecast))}${k(t("deposits_pending"), money(m.depPending))}</div>
    <div class="cols" style="margin-top:24px">
      <div><div class="section-head"><h2>${t("next_appts")}</h2><button class="btn ghost" data-nav="appointments">${t("see_all")}</button></div>
        ${m.upcoming.length ? `<div class="list">${m.upcoming.slice(0, 6).map((a) => apptRow(a, true)).join("")}</div>` : `<div class="empty">${t("none_upcoming")}</div>`}</div>
      <div>${hasModule("pmu") ? `<div class="section-head" style="margin-top:4px"><h2>${t("touchups_due")}</h2></div>${m.touchups.length ? `<div class="list">${m.touchups.map((a) => `<button class="row" data-edit="appointments" data-id="${a.id}"><div class="avatar">${esc(initials(byId("clients", a.client_id)))}</div><div class="main"><div class="t">${esc(fullName(byId("clients", a.client_id)))}</div><div class="s">${esc(t("t_" + (a.extra.technique || "other")))}</div></div><div class="r">${esc(fmtDate(noon(a.extra.touchup_on)))}</div></button>`).join("")}</div>` : `<div class="empty">${t("no_touchups")}</div>`}` : ""}
        <div class="section-head" style="margin-top:20px"><h2>${t("quick_actions")}</h2></div>
        <div class="toolbar"><button class="btn ghost" data-new="clients">+ ${t("new_client")}</button><button class="btn ghost" data-new="services">+ ${t("new_service")}</button><button class="btn ghost" data-new="deposits">+ ${t("new_deposit")}</button></div></div>
    </div>`;
}

function viewAppointments() {
  const A = state.db.appointments.slice().sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  let list;
  if (state.apptTab === "day") list = A.filter((a) => ymd(new Date(a.starts_at)) === state.apptDay);
  else if (state.apptTab === "upcoming") list = A.filter((a) => new Date(a.starts_at) >= startOfDay(new Date()));
  else list = A.slice().reverse();
  const tab = (k, l) => `<button class="pill ${state.apptTab === k ? "on" : ""}" data-appttab="${k}">${l}</button>`;
  const dayBar = state.apptTab === "day" ? `<div class="toolbar">
      <button class="btn ghost" data-day="-1" aria-label="${t("prev")}">‹</button>
      <input type="date" value="${state.apptDay}" data-dayinput style="max-width:180px">
      <button class="btn ghost" data-day="1" aria-label="${t("next")}">›</button>
      <button class="pill" data-day="0">${t("today")}</button></div>
      <h3 style="margin:0 0 10px">${esc(fmtLong(noon(state.apptDay)))}</h3>` : "";
  return head(BRAND, t("appointments"), `<button class="btn" data-new="appointments">+ ${t("add")}</button>`) +
    `<div class="tabs">${tab("day", t("day"))}${tab("upcoming", t("upcoming"))}${tab("all", t("all"))}</div>` + dayBar +
    (list.length ? `<div class="list">${list.map((a) => apptRow(a, state.apptTab !== "day")).join("")}</div>` : `<div class="empty">${t("empty_appts")}</div>`);
}

function viewClients() {
  const q = state.clientQuery.trim().toLowerCase();
  const list = state.db.clients.filter((c) => !q || [c.first_name, c.last_name, c.phone, c.email].join(" ").toLowerCase().includes(q)).sort((a, b) => fullName(a).localeCompare(fullName(b)));
  return head(BRAND, t("clients"), `<button class="btn" data-new="clients">+ ${t("add")}</button>`) +
    `<div class="toolbar"><input class="search" type="search" placeholder="${esc(t("search"))}" value="${esc(state.clientQuery)}" data-clientsearch></div>` +
    (list.length ? `<div class="list">${list.map((c) => { const n = state.db.appointments.filter((a) => a.client_id === c.id).length;
      return `<button class="row" data-edit="clients" data-id="${c.id}"><div class="avatar">${esc(initials(c))}</div><div class="main"><div class="t">${esc(fullName(c))}</div><div class="s">${esc(c.phone || c.email || "")}</div></div><div class="r muted">${n} ${t("appts_count")}</div></button>`; }).join("")}</div>` : `<div class="empty">${t("empty_clients")}</div>`);
}

function viewServices() {
  const list = state.db.services.slice().sort((a, b) => (a.category || "").localeCompare(b.category || "") || a.name.localeCompare(b.name));
  return head(BRAND, t("services"), `<button class="btn" data-new="services">+ ${t("add")}</button>`) +
    (list.length ? `<div class="list">${list.map((s) => `<button class="row" data-edit="services" data-id="${s.id}"><div class="main"><div class="t">${esc(s.name)}</div><div class="s">${esc(s.category || "")}${s.category ? " · " : ""}${s.duration_min} ${t("min")}${num(s.deposit) ? " · " + t("deposit") + " " + money(s.deposit) : ""}</div></div><div class="r"><div style="font-weight:700;font-size:16px">${money(s.price)}</div>${s.active ? "" : badge("cancelled", t("inactive"))}</div></button>`).join("")}</div>` : `<div class="empty">${t("empty_services")}</div>`);
}

function viewDeposits() {
  const D = state.db.deposits.filter((d) => state.depositFilter === "all" || d.status === state.depositFilter).sort((a, b) => (b.paid_on || b.created_at || "").localeCompare(a.paid_on || a.created_at || ""));
  const sum = (st) => state.db.deposits.filter((d) => d.status === st).reduce((s, d) => s + num(d.amount), 0);
  const tab = (k, l) => `<button class="pill ${state.depositFilter === k ? "on" : ""}" data-depfilter="${k}">${l}</button>`;
  return head(BRAND, t("deposits"), `<button class="btn" data-new="deposits">+ ${t("add")}</button>`) +
    `<div class="grid kpis" style="margin-bottom:16px"><div class="card kpi"><div class="l">${t("dp_paid")}</div><div class="v">${money(sum("paid"))}</div></div><div class="card kpi"><div class="l">${t("dp_pending")}</div><div class="v">${money(sum("pending"))}</div></div><div class="card kpi"><div class="l">${t("dp_refunded")}</div><div class="v">${money(sum("refunded"))}</div></div></div>` +
    `<div class="tabs">${tab("all", t("all"))}${tab("pending", t("dp_pending"))}${tab("paid", t("dp_paid"))}${tab("refunded", t("dp_refunded"))}</div>` +
    (D.length ? `<div class="list">${D.map((d) => { const c = byId("clients", d.client_id), a = byId("appointments", d.appointment_id);
      return `<button class="row" data-edit="deposits" data-id="${d.id}"><div class="avatar">${esc(initials(c))}</div><div class="main"><div class="t">${esc(fullName(c))}</div><div class="s">${esc(t("m_" + d.method))}${d.paid_on ? " · " + esc(fmtDate(noon(d.paid_on))) : ""}${a ? " · " + esc(fmtDate(a.starts_at)) : ""}</div></div><div class="r"><div style="font-weight:700;font-size:16px">${money(d.amount)}</div>${badge(d.status, t("dp_" + d.status))}</div></button>`; }).join("")}</div>` : `<div class="empty">${t("empty_deposits")}</div>`);
}

// ---------- copilote ----------
function briefingLines(m) {
  const L = I18N[lang], out = [];
  out.push(m.todays.length ? L.b_today(m.todays.length, hm(new Date(m.todays[0].starts_at))) : L.b_none_today);
  if (m.depPending > 0) out.push(L.b_deposits(money(m.depPending)));
  if (hasModule("pmu") && m.touchups.length) out.push(L.b_touchups(m.touchups.length));
  const online = state.db.appointments.filter((a) => a.status === "pending" && a.extra && a.extra.source === "online" && new Date(a.starts_at) >= new Date()).length;
  if (online) out.splice(1, 0, L.b_online(online));
  if (m.birthdays.length) out.push(L.b_birthdays(m.birthdays.length));
  out.push(L.b_forecast(money(m.revenue), money(m.forecast)));
  return out;
}
function analyze() {
  const now = new Date(), sod = startOfDay(now), A = state.db.appointments;
  const from = addDays(sod, -56), to = addDays(sod, 14);
  const occ = [0, 0, 0, 0, 0, 0, 0];
  A.filter((a) => isActive(a)).forEach((a) => { const d = new Date(a.starts_at); if (d >= from && d < to) occ[d.getDay()]++; });
  const done = A.filter((a) => a.status === "done");
  const rev = {}; done.forEach((a) => { rev[a.service_id] = (rev[a.service_id] || 0) + num(a.price); });
  const totalRev = Object.values(rev).reduce((s, v) => s + v, 0);
  const counts = {}; A.forEach((a) => { counts[a.service_id] = (counts[a.service_id] || 0) + 1; });
  const past = A.filter((a) => new Date(a.starts_at) < now);
  const lost = past.filter((a) => ["no_show", "cancelled"].includes(a.status)).length;
  const lastVisit = {}; A.filter((a) => a.status === "done").forEach((a) => { if (!lastVisit[a.client_id] || a.starts_at > lastVisit[a.client_id]) lastVisit[a.client_id] = a.starts_at; });
  const hasFuture = new Set(A.filter((a) => isActive(a) && new Date(a.starts_at) >= sod).map((a) => a.client_id));
  const inactive = state.db.clients.filter((c) => lastVisit[c.id] && new Date(lastVisit[c.id]) < addDays(sod, -90) && !hasFuture.has(c.id));
  return { occ, rev, totalRev, counts, past, lost, inactive, avg: done.length ? done.reduce((s, a) => s + num(a.price), 0) / done.length : 0, lastVisit };
}
function viewCopilot() {
  const m = metrics(), x = analyze(), L = I18N[lang], adv = allowed("pro");
  const insights = [];
  const openDays = [1, 2, 3, 4, 5, 6]; // lun-sam
  if (state.db.appointments.length >= 3) {
    const slow = openDays.reduce((a, b) => (x.occ[b] < x.occ[a] ? b : a), openDays[0]);
    insights.push(["📅", L.i_slow(weekdayName(slow)), L.i_slow_tip]);
    const top = Object.entries(x.rev).sort((a, b) => b[1] - a[1])[0];
    if (top && x.totalRev > 0) { const s = byId("services", top[0]); if (s) insights.push(["💶", L.i_top(s.name, Math.round((top[1] / x.totalRev) * 100)), L.i_top_tip]); }
    const low = state.db.services.filter((s) => s.active !== false).sort((a, b) => (x.counts[a.id] || 0) - (x.counts[b.id] || 0))[0];
    if (low && (x.counts[low.id] || 0) <= 1 && state.db.services.length > 2) insights.push(["🧩", L.i_low(low.name), L.i_low_tip]);
    if (x.past.length >= 3) { const p = Math.round((x.lost / x.past.length) * 100); if (p >= 5) insights.push(["⏰", L.i_noshow(p), L.i_noshow_tip]); }
    if (x.inactive.length) insights.push(["💌", L.i_inactive(x.inactive.length), L.i_inactive_tip]);
    if (x.avg) insights.push(["🛍️", L.i_avg(money(x.avg)), L.i_avg_tip]);
  } else insights.push(["✨", L.i_empty, ""]);
  const max = Math.max(1, ...x.occ), order = [1, 2, 3, 4, 5, 6, 0], minOpen = Math.min(...openDays.map((i) => x.occ[i]));
  const bars = `<div class="bars">${order.map((i) => `<div class="${x.occ[i] === minOpen && i !== 0 ? "low" : ""}" style="height:${Math.round((x.occ[i] / max) * 100)}%" title="${x.occ[i]}"></div>`).join("")}</div><div class="bars-l">${order.map((i) => `<span>${esc(weekdayName(i).slice(0, 3))}</span>`).join("")}</div>`;
  const c = state.campaign;
  const svcOpts = state.db.services.map((s) => `<option value="${s.id}" ${c.service === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("");
  return head(BRAND, t("copilot")) +
    `<div class="card hero" style="margin-bottom:16px"><div class="eyebrow" style="color:#fff;opacity:.85">${t("briefing")}</div><ul style="margin:8px 0 0;padding-left:18px;line-height:1.7">${briefingLines(m).map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>` +
    (adv ? `<div class="cols"><div><h2 style="margin-bottom:12px">${t("insights")}</h2><div class="list">${insights.map(([ic, a, b]) => `<div class="card insight"><div class="dot">${ic}</div><div><strong>${esc(a)}</strong>${b ? `<p>${esc(b)}</p>` : ""}</div></div>`).join("")}</div></div>
      <div><div class="card"><h3>${t("occupancy")}</h3>${bars}</div>
      ${x.inactive.length ? `<div class="card" style="margin-top:12px"><h3>${t("inactive_list")}</h3><div class="list" style="margin-top:10px">${x.inactive.map((cl) => `<button class="row" data-edit="clients" data-id="${cl.id}"><div class="avatar">${esc(initials(cl))}</div><div class="main"><div class="t">${esc(fullName(cl))}</div><div class="s">${esc(fmtDate(x.lastVisit[cl.id]))}</div></div></button>`).join("")}</div></div>` : ""}</div></div>
      <div class="card" style="margin-top:16px"><h2>${t("campaigns")}</h2>
        <div class="two" style="margin-top:12px"><div class="field"><label>${t("goal")}</label><select data-camp="goal">${["slow", "winback", "promo", "loyal"].map((g) => `<option value="${g}" ${c.goal === g ? "selected" : ""}>${t("g_" + g)}</option>`).join("")}</select></div>
        <div class="field"><label>${t("channel")}</label><select data-camp="channel">${["sms", "insta", "email"].map((g) => `<option value="${g}" ${c.channel === g ? "selected" : ""}>${t("c_" + g)}</option>`).join("")}</select></div></div>
        <div class="field"><label>${t("service")}</label><select data-camp="service"><option value="">${t("choose")}</option>${svcOpts}</select></div>
        <pre class="copy" id="camptext">${esc(campaignText())}</pre>
        <div class="toolbar"><button class="btn" data-action="copycamp">${t("copy")}</button></div>
        <p class="notice">${t("ai_soon")}</p></div>`
      : `<p class="notice">${t("locked_copilot")}</p><div class="toolbar" style="margin-top:12px"><button class="btn" data-nav="plans">${t("plans")}</button></div>`);
}
function campaignText() {
  const c = state.campaign, x = analyze(), biz = state.ws?.name || BRAND, fr = lang === "fr";
  const svc = byId("services", c.service) || state.db.services[0];
  const sname = svc ? svc.name : (fr ? "nos prestations" : "our services");
  const slow = [1, 2, 3, 4, 5, 6].reduce((a, b) => (x.occ[b] < x.occ[a] ? b : a), 1), day = weekdayName(slow);
  const T = {
    slow: fr ? [`✨ Les ${day}s chez ${biz} : -10 % sur ${sname} !`, `Profitez d'un moment rien que pour vous ce ${day}. Places limitées, réservez vite.`]
             : [`✨ ${day}s at ${biz}: 10% off ${sname}!`, `Treat yourself this ${day}. Limited spots — book now.`],
    winback: fr ? [`Vous nous manquez 💜`, `Cela fait un moment ! Pour votre retour chez ${biz}, nous vous offrons une attention sur ${sname}. Répondez à ce message pour réserver.`]
                : [`We miss you 💜`, `It's been a while! Come back to ${biz} and enjoy a special treat on ${sname}. Reply to this message to book.`],
    promo: fr ? [`Zoom sur ${sname} ✨`, `Découvrez ${sname} chez ${biz}${svc ? ` : ${svc.duration_min} min, ${money(svc.price)}` : ""}. Résultat naturel, accompagnement personnalisé. Réservez votre créneau !`]
              : [`Spotlight: ${sname} ✨`, `Discover ${sname} at ${biz}${svc ? `: ${svc.duration_min} min, ${money(svc.price)}` : ""}. Natural results, personal care. Book your slot!`],
    loyal: fr ? [`Merci 💜`, `Merci pour votre confiance ! Parrainez une amie : vous recevez toutes les deux une attention lors de votre prochain rendez-vous chez ${biz}.`]
              : [`Thank you 💜`, `Thank you for your trust! Refer a friend and you'll both get a treat at your next visit to ${biz}.`],
  }[c.goal];
  if (c.channel === "sms") return `${T[0]} ${T[1]}`;
  if (c.channel === "insta") return `${T[0]}\n\n${T[1]}\n\n📍 ${biz}\n#${(sname || "").replace(/[^\p{L}\p{N}]/gu, "")} #${biz.replace(/[^\p{L}\p{N}]/gu, "")}`;
  return (fr ? "Objet : " : "Subject: ") + T[0] + "\n\n" + (fr ? "Bonjour {prénom},\n\n" : "Hi {first name},\n\n") + T[1] + "\n\n" + biz;
}

// ---------- abonnement ----------
function viewPlans() {
  const s = sub(), eff = effectivePlan(), left = trialDaysLeft(s);
  const status = s ? `${badge(s.status, t("sub_" + s.status))}${s.status === "trial" ? ` <span class="muted small">${t("trial_until")} ${esc(fmtLong(noon(s.trial_ends)))} · ${left} ${t("days_left")}</span>` : ""}` : "";
  const card = (p) => { const P = PLANS[p], cur_ = s && s.plan === p && s.status !== "canceled";
    return `<div class="card plan ${cur_ ? "current" : ""}">${cur_ ? `<span class="chip ribbon">${t("current_plan")}</span>` : ""}
      <div class="eyebrow">${BRAND}</div><h2>${t("plan_" + p)}</h2><div class="price">${P.price} €<small> ${t("per_month")}</small></div>
      <ul>${P.features.map((f) => `<li>${t(f)}</li>`).join("")}</ul>
      ${cur_ ? "" : `<button class="btn ${p === "pro" ? "grad" : "ghost"}" data-plan="${p}">${s && s.status === "trial" ? t("choose_plan") : t("subscribe")}</button>`}</div>`; };
  const mods = Object.keys(MODULES).map((k) => { const M = MODULES[k], on = hasModule(k), ok = allowed(M.plan);
    return `<div class="row" style="cursor:default"><div class="main"><div class="t">${t("mod_" + k)} ${M.status === "soon" ? badge("pending", t("soon")) : ""} ${M.addon ? badge("done", t("addon")) : ""}</div><div class="s" style="white-space:normal">${t("mod_" + k + "_d")}</div><div class="lock">${t("included_in")} ${t("plan_" + M.plan)}+</div></div>
      ${M.status === "ready" ? (ok ? `<button class="pill ${on ? "on" : ""}" data-module="${k}">${on ? t("enabled") : t("enable")}</button>` : `<span class="lock">🔒 ${t("plan_" + M.plan)}</span>`) : ""}</div>`; }).join("");
  return head(BRAND, t("plans")) + `<div style="margin-bottom:14px">${status}</div>
    ${!s || (s.status === "canceled" && !state.store.live) ? `<div class="toolbar"><button class="btn grad" data-action="trial">${t("start_trial")}</button></div>` : ""}
    <div class="grid plans">${["starter", "pro", "studio"].map(card).join("")}</div>
    <p class="notice" style="margin-top:14px">${t("payment_soon")}</p>
    ${s && s.status !== "canceled" ? `<div class="toolbar" style="margin-top:10px"><button class="btn danger" data-action="cancelsub">${t("cancel_sub")}</button></div>` : ""}
    <h2 style="margin:26px 0 12px">${t("addons_title")}</h2><div class="list">${mods}</div>
    <p class="muted small" style="margin-top:10px">${t("current_plan")} : ${t("plan_" + eff)}</p>`;
}

function viewSettings() {
  const live = state.store.live, ws = state.ws || {};
  const opt = (v, l, sel) => `<option value="${esc(v)}" ${sel === v ? "selected" : ""}>${esc(l)}</option>`;
  return head(BRAND, t("settings")) + `<div class="card">
    <div class="field"><label for="ws_name">${t("business")}</label><input id="ws_name" value="${esc(ws.name || "")}" data-ws="name"></div>
    <div class="two"><div class="field"><label for="ws_sector">${t("sector")}</label><select id="ws_sector" data-ws="sector">${SECTORS.map((s) => opt(s, t("s_" + s), ws.sector)).join("")}</select></div>
    <div class="field"><label for="ws_cur">${t("currency")}</label><select id="ws_cur" data-ws="currency">${CURRENCIES.map((c) => opt(c, c, ws.currency)).join("")}</select></div></div>
    <div class="field"><label>${t("language")}</label><div class="tabs" style="margin:0"><button class="pill ${lang === "fr" ? "on" : ""}" data-setlang="fr">Français</button><button class="pill ${lang === "en" ? "on" : ""}" data-setlang="en">English</button></div></div>
    <div class="field"><label>${t("theme")}</label><div class="tabs" style="margin:0">${["auto", "light", "dark"].map((th) => `<button class="pill ${theme === th ? "on" : ""}" data-settheme="${th}">${t("th_" + th)}</button>`).join("")}</div></div>
    <div class="field"><label>${t("data_mode")}</label><div>${live ? `<span class="chip live">${t("mode_live")}</span> <span class="muted small">${esc(state.user?.email || "")}</span>` : `<span class="chip">${t("mode_demo")}</span><p class="notice" style="margin-top:10px">${t("demo_note")}</p>`}</div></div>
    <div class="toolbar"><button class="btn ghost" data-nav="plans">${t("modules")}</button><button class="btn ghost" data-action="export">${t("export")}</button>
    ${live ? `<button class="btn danger" data-action="logout">${t("logout")}</button>` : `<button class="btn danger" data-action="resetdemo">${t("reset_demo")}</button>`}</div></div>
    ${bookingSettings()}
    <p class="muted small" style="margin-top:18px">${BRAND} · v1.1 · ${t("tagline")} · <a href="/legal" target="_blank" rel="noopener">${t("legal")}</a></p>`;
}
function bookingUrl() { return `${location.origin}/r/${encodeURIComponent(state.ws.slug || "")}`; }
function bookingSettings() {
  if (!moduleUsable("booking")) return "";
  const ws = state.ws, H = ws.hours || DEFAULT_HOURS, on = !!ws.booking_enabled;
  const day = (i) => { const r = (H[i] || [])[0]; return `<div class="row hours-row"><label class="check"><input type="checkbox" data-hour-open="${i}" ${r ? "checked" : ""}> ${esc(weekdayName(i))}</label>
      ${r ? `<span class="hours-times"><input type="time" value="${r[0]}" data-hour-from="${i}" aria-label="${esc(weekdayName(i))} ⇢"><span class="muted">→</span><input type="time" value="${r[1]}" data-hour-to="${i}" aria-label="${esc(weekdayName(i))} ⇠"></span>` : `<span class="muted small">${t("closed")}</span>`}</div>`; };
  return `<div class="card" style="margin-top:16px"><h2>${t("booking_title")}</h2>
    <div class="field" style="margin-top:12px"><label class="check"><input type="checkbox" data-ws-check="booking_enabled" ${on ? "checked" : ""}> ${t("booking_on")}</label></div>
    <div class="field"><label for="ws_slug">${t("booking_slug")}</label><input id="ws_slug" value="${esc(ws.slug || "")}" data-ws-slug></div>
    ${on ? `<div class="field"><label>${t("booking_link")}</label><pre class="copy" style="margin:0" id="booklink">${esc(bookingUrl())}</pre>
      <div class="toolbar" style="margin-top:8px"><button class="btn" data-action="copylink">${t("copy_link")}</button><a class="btn ghost" href="${esc(bookingUrl())}" target="_blank" rel="noopener">${t("open_link")}</a></div></div>` : ""}
    <div class="field"><label for="ws_note">${t("booking_note")}</label><textarea id="ws_note" data-ws-note>${esc(ws.booking_note || "")}</textarea></div>
    <label>${t("hours")}</label><div class="list">${[1, 2, 3, 4, 5, 6, 0].map(day).join("")}</div></div>`;
}

const VIEWS = { dashboard: viewDashboard, appointments: viewAppointments, clients: viewClients, services: viewServices, deposits: viewDeposits, copilot: viewCopilot, plans: viewPlans, settings: viewSettings };
function render() {
  if (!VIEWS[state.view]) state.view = "dashboard";
  document.documentElement.lang = lang;
  const y = window.scrollY, changed = render.last !== state.view; render.last = state.view;
  $app.innerHTML = shell(VIEWS[state.view]()); if (changed) document.getElementById("main").classList.add("enter"); window.scrollTo(0, y);
}

// ---------- formulaires ----------
const opt = (v, l, sel) => `<option value="${esc(v)}" ${String(sel ?? "") === String(v) ? "selected" : ""}>${esc(l)}</option>`;
function fieldHTML(f, r) {
  const v = f.extra ? (r.extra || {})[f.name] ?? f.default ?? "" : r[f.name] ?? f.default ?? "";
  const nm = (f.extra ? "x_" : "") + f.name, req = f.required ? "required" : "";
  const label = esc(t(f.label)) + (f.money ? ` (${cur()})` : "") + (f.required ? " *" : "");
  if (f.type === "checkbox") return `<div class="field"><label class="check"><input type="checkbox" name="${nm}" ${v ? "checked" : ""}> ${esc(t(f.label))}</label></div>`;
  let input;
  if (f.type === "textarea") input = `<textarea name="${nm}" id="f_${nm}">${esc(v)}</textarea>`;
  else if (f.type === "select") input = `<select name="${nm}" id="f_${nm}" ${req}>${f.options().map(([ov, ol]) => opt(ov, ol, v)).join("")}</select>`;
  else input = `<input type="${f.type || "text"}" name="${nm}" id="f_${nm}" value="${esc(v)}" ${req} ${f.type === "number" ? 'step="0.01" min="0" inputmode="decimal"' : ""}>`;
  return `<div class="field"><label for="f_${nm}">${label}</label>${input}</div>`;
}
const clientOpts = () => [["", t("choose")], ...state.db.clients.slice().sort((a, b) => fullName(a).localeCompare(fullName(b))).map((c) => [c.id, fullName(c)])];
const PMU_APPT = [{ row: [{ name: "technique", label: "technique", type: "select", extra: true, options: () => [["", t("choose")], ...PMU_TECHNIQUES.map((x) => [x, t("t_" + x)])] }, { name: "touchup_on", label: "touchup_on", type: "date", extra: true }] },
  { row: [{ name: "pigment", label: "pigment", extra: true }, { name: "needle", label: "needle", extra: true }] }];
const PMU_CLIENT = [{ name: "skin_type", label: "skin_type", extra: true }, { name: "contraindications", label: "contraindications", type: "textarea", extra: true },
  { row: [{ name: "consent", label: "consent", type: "checkbox", extra: true }, { name: "consent_date", label: "date", type: "date", extra: true }] }];
const FORMS = {
  clients: { title: ["new_client", "clients"], module: { pmu: PMU_CLIENT }, fields: [
    { row: [{ name: "first_name", label: "first_name", required: true }, { name: "last_name", label: "last_name" }] },
    { row: [{ name: "phone", label: "phone", type: "tel" }, { name: "email", label: "email", type: "email" }] },
    { name: "birthday", label: "birthday", type: "date" }, { name: "notes", label: "notes", type: "textarea" }] },
  services: { title: ["new_service", "services"], fields: [
    { name: "name", label: "name", required: true }, { name: "category", label: "category" },
    { row: [{ name: "duration_min", label: "duration", type: "number", default: 60, required: true }, { name: "price", label: "price", type: "number", money: true, default: 0, required: true }] },
    { name: "deposit", label: "deposit", type: "number", money: true, default: 0 }, { name: "active", label: "active", type: "checkbox", default: true }] },
  appointments: { title: ["new_appt", "appointments"], module: { pmu: PMU_APPT }, fields: [
    { name: "client_id", label: "client", type: "select", required: true, options: clientOpts },
    { name: "service_id", label: "service", type: "select", options: () => [["", t("choose")], ...state.db.services.filter((s) => s.active !== false).map((s) => [s.id, `${s.name} — ${money(s.price)}`])] },
    { row: [{ name: "_date", label: "date", type: "date", required: true }, { name: "_time", label: "time", type: "time", required: true }] },
    { row: [{ name: "duration_min", label: "duration", type: "number", default: 60, required: true }, { name: "price", label: "price", type: "number", money: true, default: 0 }] },
    { row: [{ name: "deposit_required", label: "deposit_required", type: "number", money: true, default: 0 }, { name: "status", label: "status", type: "select", default: "pending", options: () => ["pending", "confirmed", "done", "cancelled", "no_show"].map((s) => [s, t("st_" + s)]) }] },
    { name: "notes", label: "notes", type: "textarea" }] },
  deposits: { title: ["new_deposit", "deposits"], fields: [
    { name: "client_id", label: "client", type: "select", required: true, options: clientOpts },
    { name: "appointment_id", label: "appointment", type: "select", options: () => [["", t("none")], ...state.db.appointments.slice().sort((a, b) => b.starts_at.localeCompare(a.starts_at)).map((a) => [a.id, `${fmtDate(a.starts_at)} ${hm(new Date(a.starts_at))} — ${fullName(byId("clients", a.client_id))}`])] },
    { row: [{ name: "amount", label: "amount", type: "number", money: true, required: true }, { name: "method", label: "method", type: "select", default: "card", options: () => ["card", "cash", "transfer", "online", "other"].map((m) => [m, t("m_" + m)]) }] },
    { row: [{ name: "status", label: "status", type: "select", default: "paid", options: () => ["pending", "paid", "refunded"].map((s) => [s, t("dp_" + s)]) }, { name: "paid_on", label: "paid_on", type: "date" }] },
    { name: "note", label: "notes", type: "textarea" }] },
};
const activeModuleFields = (tb) => Object.entries(FORMS[tb].module || {}).filter(([m]) => moduleUsable(m));
const allFields = (tb) => [...FORMS[tb].fields, ...activeModuleFields(tb).flatMap(([, f]) => f)].flatMap((f) => f.row || [f]);
const renderFields = (fields, r) => fields.map((f) => f.row ? `<div class="two">${f.row.map((x) => fieldHTML(x, r)).join("")}</div>` : fieldHTML(f, r)).join("");

function historyHTML(tb, r) {
  if (tb === "clients" && r.id) {
    const ap = state.db.appointments.filter((a) => a.client_id === r.id).sort((a, b) => b.starts_at.localeCompare(a.starts_at));
    const dp = state.db.deposits.filter((d) => d.client_id === r.id && d.status === "paid").reduce((s, d) => s + num(d.amount), 0);
    const total = ap.filter((a) => a.status === "done").reduce((s, a) => s + num(a.price), 0);
    return `<div style="margin-top:18px"><h3>${t("history")}</h3><p class="muted small">${ap.length} ${t("appts_count")} · ${money(total)} · ${t("deposits")} ${money(dp)}</p>${ap.length ? `<div class="list">${ap.map((a) => apptRow(a, true)).join("")}</div>` : `<p class="muted">${t("no_history")}</p>`}</div>`;
  }
  if (tb === "appointments" && r.id) {
    const dp = depositsFor(r.id);
    return `<div style="margin-top:18px"><h3>${t("deposits")}</h3>${dp.length ? `<div class="list">${dp.map((d) => `<div class="row" style="cursor:default"><div class="main"><div class="t">${money(d.amount)}</div><div class="s">${esc(t("m_" + d.method))}${d.paid_on ? " · " + esc(fmtDate(noon(d.paid_on))) : ""}</div></div>${badge(d.status, t("dp_" + d.status))}</div>`).join("")}</div>` : `<p class="muted small">—</p>`}
      <div class="toolbar" style="margin-top:10px"><button type="button" class="btn ghost" data-depositfor="${r.id}">+ ${t("record_deposit")}</button></div></div>`;
  }
  return "";
}

let modalCtx = null;
function openSheet(title, inner) {
  closeModal();
  const el = document.createElement("div"); el.className = "modal"; el.id = "modal";
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-head"><h2>${esc(title)}</h2><button class="x" data-close aria-label="${t("cancel")}">×</button></div>${inner}</div>`;
  document.body.appendChild(el); return el;
}
function openForm(tb, id, preset) {
  const def = FORMS[tb];
  const r = id ? JSON.parse(JSON.stringify(byId(tb, id))) : { ...(preset || {}) };
  if (tb === "appointments") {
    let d; if (r.starts_at) d = new Date(r.starts_at); else if (state.view === "appointments") d = new Date(state.apptDay + "T09:00"); else { d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); }
    r._date = ymd(d); r._time = hm(d);
  }
  if (tb === "deposits" && !id && !r.paid_on) r.paid_on = ymd(new Date());
  const mods = activeModuleFields(tb).map(([m, f]) => `<div class="module-box"><div class="eyebrow">${t("mod_" + m)}</div>${renderFields(f, r)}</div>`).join("");
  const el = openSheet(id ? `${t("edit")} · ${t(def.title[1]).toLowerCase()}` : t(def.title[0]),
    `<form id="form" novalidate>${renderFields(def.fields, r)}${mods}<p class="small" id="formerr" style="color:var(--bad)"></p>
    <div class="actions">${id ? `<button type="button" class="btn danger" data-delete>${t("delete")}</button>` : ""}<span class="sp"></span><button type="button" class="btn ghost" data-close>${t("cancel")}</button><button type="submit" class="btn">${t("save")}</button></div></form>${historyHTML(tb, r)}`);
  modalCtx = { tb, id, original: r };
  if (tb === "appointments") {
    el.querySelector('[name="service_id"]').addEventListener("change", (e) => {
      const s = byId("services", e.target.value); if (!s) return;
      el.querySelector('[name="duration_min"]').value = s.duration_min; el.querySelector('[name="price"]').value = s.price; el.querySelector('[name="deposit_required"]').value = s.deposit || 0;
    });
    const st = el.querySelector('[name="status"]'), tu = el.querySelector('[name="x_touchup_on"]');
    if (tu) st.addEventListener("change", () => { if (st.value === "done" && !tu.value) tu.value = ymd(addDays(new Date(el.querySelector('[name="_date"]').value + "T12:00"), 42)); });
  }
  const first = el.querySelector("input,select,textarea"); if (first && !("ontouchstart" in window)) first.focus();
}
function closeModal() { const m = document.getElementById("modal"); if (m) m.remove(); modalCtx = null; }

function collect(tb, form) {
  const out = {}, extra = { ...((modalCtx && modalCtx.original && modalCtx.original.extra) || {}) };
  let hasExtra = false;
  for (const f of allFields(tb)) {
    const el = form.elements[(f.extra ? "x_" : "") + f.name];
    let v;
    if (f.type === "checkbox") v = el.checked;
    else { v = el.value.trim(); if (f.required && !v) throw new Error(`${t(f.label)} : ${t("required")}`); if (f.type === "number") v = v === "" ? 0 : num(v); else if (v === "") v = null; }
    if (f.extra) { extra[f.name] = v; hasExtra = true; } else out[f.name] = v;
  }
  if (hasExtra || (modalCtx && modalCtx.original && modalCtx.original.extra)) out.extra = extra;
  if (tb === "appointments") { out.starts_at = new Date(`${out._date}T${out._time}`).toISOString(); delete out._date; delete out._time; out.duration_min = Math.max(5, Math.round(out.duration_min || 60)); }
  if (tb === "services") out.duration_min = Math.max(5, Math.round(out.duration_min || 60));
  if ((tb === "clients" || tb === "appointments") && !out.extra) out.extra = {};
  return out;
}
async function saveForm(form) {
  const { tb, id } = modalCtx, err = form.querySelector("#formerr");
  let row; try { row = collect(tb, form); } catch (e) { err.textContent = e.message; return; }
  const btn = form.querySelector('[type="submit"]'); btn.disabled = true;
  try { if (id) await state.store.update(tb, id, row); else await state.store.insert(tb, row); await reload([tb]); closeModal(); render(); toast(t("saved")); }
  catch (e) { err.textContent = e.message || String(e); btn.disabled = false; }
}
function toast(msg) { document.querySelectorAll(".toast").forEach((x) => x.remove()); const el = document.createElement("div"); el.className = "toast"; el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 2200); }

// ---------- actions abonnement / modules / espace ----------
async function subAction(kind, plan) {
  const s = sub();
  try {
    if (kind === "trial") {
      const patch = { plan: "pro", status: "trial", trial_ends: ymd(addDays(new Date(), TRIAL_DAYS)) };
      if (s) await state.store.update("subscriptions", s.id, patch); else await state.store.insert("subscriptions", { ...patch, addons: [] });
    } else if (kind === "cancelsub") { if (!s || !confirm(t("cancel_sub") + " ?")) return; await state.store.update("subscriptions", s.id, { status: "canceled" }); }
    else if (kind === "plan") {
      if (s && s.status === "trial") await state.store.update("subscriptions", s.id, { plan }); // choix de formule pendant l'essai : aucun paiement
      else if (state.cfg.paymentsEnabled && state.store.live) return startCheckout(plan);
      else { alert(t("payment_soon")); return; } // activation payante : jamais sans prestataire validé
    }
    await reload(["subscriptions"]); render(); toast(t("saved"));
  } catch (e) { alert(e.message || e); }
}
async function startCheckout(plan) {
  const { data } = await state.sb.auth.getSession();
  const r = await fetch("/api/billing/checkout", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + (data.session && data.session.access_token) }, body: JSON.stringify({ plan, workspace_id: state.ws.id }) });
  const j = await r.json().catch(() => ({}));
  if (r.ok && j.url) location.href = j.url; else alert(t("payment_soon"));
}
async function saveWs(patch) { state.ws = await state.store.saveWorkspace(patch); }
async function toggleModule(m) {
  const mods = new Set(state.ws.modules || []); mods.has(m) ? mods.delete(m) : mods.add(m);
  await saveWs({ modules: [...mods] }); render(); toast(t("saved"));
}

// ---------- événements ----------
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-nav],[data-new],[data-edit],[data-action],[data-close],[data-delete],[data-appttab],[data-day],[data-depfilter],[data-setlang],[data-settheme],[data-depositfor],[data-authmode],[data-plan],[data-module],[data-sector]");
  if (!el) { if (e.target.id === "modal") closeModal(); return; }
  const d = el.dataset;
  if (el.tagName === "A") e.preventDefault();
  if (d.nav) { state.view = d.nav; LS.set("flowa:view", d.nav); closeModal(); render(); window.scrollTo(0, 0); }
  else if (d.new) openForm(d.new);
  else if (d.edit) openForm(d.edit, d.id);
  else if (d.close !== undefined) closeModal();
  else if (d.delete !== undefined) {
    if (!confirm(t("confirm_delete"))) return; const { tb, id } = modalCtx;
    try { await state.store.remove(tb, id); await reload(); closeModal(); render(); toast(t("deleted")); } catch (er) { alert(er.message || er); }
  }
  else if (d.appttab) { state.apptTab = d.appttab; render(); }
  else if (d.day !== undefined) { state.apptDay = d.day === "0" ? ymd(new Date()) : ymd(addDays(noon(state.apptDay), +d.day)); render(); }
  else if (d.depfilter) { state.depositFilter = d.depfilter; render(); }
  else if (d.setlang) setLang(d.setlang);
  else if (d.settheme) { theme = d.settheme; LS.set("flowa:theme", theme); applyTheme(theme); render(); }
  else if (d.plan) subAction("plan", d.plan);
  else if (d.module) toggleModule(d.module);
  else if (d.sector) { document.querySelectorAll("[data-sector]").forEach((b) => b.classList.toggle("on", b === el)); }
  else if (d.depositfor) { const a = byId("appointments", d.depositfor); openForm("deposits", null, { appointment_id: a.id, client_id: a.client_id, amount: Math.max(0, num(a.deposit_required) - depositPaid(a)) || "", status: "paid", method: "card" }); }
  else if (d.authmode) { state.authMode = d.authmode; renderAuth(); }
  else if (d.action) {
    const a = d.action;
    if (a === "lang") setLang(lang === "fr" ? "en" : "fr");
    else if (a === "theme") { const darkNow = document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches); theme = darkNow ? "light" : "dark"; LS.set("flowa:theme", theme); applyTheme(theme); render(); }
    else if (a === "more") openSheet(t("more"), `<div class="menu">${["services", "deposits", "plans", "settings"].map((v) => `<button data-nav="${v}">${icon(v)}${t(v)}</button>`).join("")}</div>`);
    else if (a === "trial" || a === "cancelsub") subAction(a);
    else if (a === "export") exportData();
    else if (a === "copylink") { try { await navigator.clipboard.writeText(bookingUrl()); } catch {} toast(t("copied")); }
    else if (a === "copycamp") { try { await navigator.clipboard.writeText(campaignText()); } catch {} toast(t("copied")); }
    else if (a === "resetdemo") { if (confirm(t("reset_confirm"))) { state.store.reset(); state.ws = await state.store.workspace(); await reload(); render(); toast(t("saved")); } }
    else if (a === "logout") { await state.sb.auth.signOut(); location.reload(); }
  }
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "form") { e.preventDefault(); saveForm(e.target); }
  if (e.target.id === "authform") { e.preventDefault(); doAuth(e.target); }
  if (e.target.id === "setupform") { e.preventDefault(); doSetup(e.target); }
});
let wsTimer = null;
document.addEventListener("input", (e) => {
  if (e.target.matches("[data-clientsearch]")) { state.clientQuery = e.target.value; const pos = e.target.selectionStart; render(); const s = document.querySelector("[data-clientsearch]"); s.focus(); try { s.setSelectionRange(pos, pos); } catch {} }
  if (e.target.matches('[data-ws="name"]')) { clearTimeout(wsTimer); const v = e.target.value; wsTimer = setTimeout(async () => { await saveWs({ name: v }); document.querySelector(".ws").textContent = "· " + v; }, 400); }
});
document.addEventListener("change", async (e) => {
  if (e.target.matches("[data-dayinput]") && e.target.value) { state.apptDay = e.target.value; render(); }
  if (e.target.matches('[data-ws="sector"],[data-ws="currency"]')) {
    const patch = { [e.target.dataset.ws]: e.target.value };
    if (patch.sector === "pmu" && !hasModule("pmu")) patch.modules = [...(state.ws.modules || []), "pmu"];
    await saveWs(patch); render(); toast(t("saved"));
  }
  if (e.target.matches("[data-ws-check]")) { await saveWs({ [e.target.dataset.wsCheck]: e.target.checked }); render(); toast(t("saved")); }
  if (e.target.matches("[data-ws-slug]")) {
    const v = slugify(e.target.value);
    try { await saveWs({ slug: v }); render(); toast(t("saved")); } catch (er) { toast(t("slug_taken")); render(); }
  }
  if (e.target.matches("[data-ws-note]")) { await saveWs({ booking_note: e.target.value }); toast(t("saved")); }
  if (e.target.matches("[data-hour-open],[data-hour-from],[data-hour-to]")) {
    const H = JSON.parse(JSON.stringify(state.ws.hours || DEFAULT_HOURS)), d = e.target.dataset;
    const i = d.hourOpen ?? d.hourFrom ?? d.hourTo;
    if (d.hourOpen !== undefined) H[i] = e.target.checked ? [["09:00", "18:00"]] : [];
    else { const r = (H[i] && H[i][0]) || ["09:00", "18:00"]; if (d.hourFrom !== undefined) r[0] = e.target.value; else r[1] = e.target.value; if (r[0] < r[1]) H[i] = [r]; }
    await saveWs({ hours: H }); render(); toast(t("saved"));
  }
  if (e.target.matches("[data-camp]")) { state.campaign[e.target.dataset.camp] = e.target.value; const p = document.getElementById("camptext"); if (p) p.textContent = campaignText(); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
function setLang(l) { lang = l; LS.set("flowa:lang", l); if (state.ws && state.store) { saveWs({ language: l }).catch(() => {}); render(); } else renderAuth(); }
function exportData() {
  const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), workspace: state.ws, ...state.db }, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `flowa-export-${ymd(new Date())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- connexion & configuration initiale ----------
function authFrame(inner) {
  return `<div class="auth"><div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><a class="logo" href="/">${LOGO}<b>flowa</b></a><button class="icon-btn" data-action="lang">${lang === "fr" ? "EN" : "FR"}</button></div>
    <p class="muted" style="margin:6px 0 18px">${t("tagline")}</p>${inner}</div></div>`;
}
function renderAuth(msg, isErr) {
  const signup = state.authMode === "signup";
  $app.innerHTML = authFrame(`<h2 style="margin-bottom:16px">${signup ? t("signup") : t("login")}</h2>
    <form id="authform"><div class="field"><label for="ae">${t("email")}</label><input id="ae" name="email" type="email" autocomplete="email" required></div>
    <div class="field"><label for="ap">${t("password")}</label><input id="ap" name="password" type="password" minlength="6" autocomplete="${signup ? "new-password" : "current-password"}" required></div>
    ${msg ? `<p class="small" style="color:${isErr ? "var(--bad)" : "var(--ok)"}">${esc(msg)}</p>` : ""}
    <button class="btn grad" style="width:100%" type="submit">${signup ? t("signup") : t("login")}</button></form>
    <p style="text-align:center;margin:16px 0 0"><button class="pill" style="border:0;background:none" data-authmode="${signup ? "login" : "signup"}">${signup ? t("have_account") : t("no_account")}</button></p>`);
}
function renderSetup(err) {
  $app.innerHTML = authFrame(`<h2>${t("setup_title")}</h2><p class="muted">${t("setup_sub")}</p>
    <form id="setupform"><div class="field"><label for="sn">${t("business")}</label><input id="sn" name="name" required></div>
    <div class="field"><label for="ss">${t("sector")}</label><select id="ss" name="sector">${SECTORS.map((s) => `<option value="${s}">${esc(t("s_" + s))}</option>`).join("")}</select></div>
    <div class="field"><label for="sc">${t("currency")}</label><select id="sc" name="currency">${CURRENCIES.map((c) => `<option>${c}</option>`).join("")}</select></div>
    ${err ? `<p class="small" style="color:var(--bad)">${esc(err)}</p>` : ""}<button class="btn grad" style="width:100%" type="submit">${t("setup_go")}</button></form>`);
}
async function doSetup(form) {
  const name = form.name.value.trim(); if (!name) return;
  const sector = form.sector.value;
  try { state.ws = await state.store.createWorkspace({ name, sector, currency: form.currency.value, language: lang, timezone: browserTz(), slug: slugify(name) + "-" + Math.random().toString(36).slice(2, 6), modules: sector === "pmu" ? ["pmu", "copilot", "booking"] : ["copilot", "booking"] }); await loadApp(); }
  catch (e) { renderSetup(e.message || String(e)); }
}
async function doAuth(form) {
  const email = form.email.value.trim(), password = form.password.value;
  try {
    if (state.authMode === "signup") { const { data, error } = await state.sb.auth.signUp({ email, password }); if (error) throw error; if (!data.session) { state.authMode = "login"; return renderAuth(t("check_email")); } }
    else { const { error } = await state.sb.auth.signInWithPassword({ email, password }); if (error) throw error; }
  } catch (e) { renderAuth(`${t("auth_error")} : ${e.message || e}`, true); }
}

// ---------- démarrage ----------
async function loadApp() {
  try { await reload(); } catch (e) { $app.innerHTML = authFrame(`<h2>${t("load_error")}</h2><p class="muted">${esc(e.message || e)}</p>`); return; }
  if (state.ws && state.ws.language && state.ws.language !== lang && !LS.get("flowa:lang", null)) lang = state.ws.language;
  render();
}
async function startApp(store) {
  state.store = store;
  try { state.ws = await store.workspace(); } catch (e) { $app.innerHTML = authFrame(`<h2>${t("load_error")}</h2><p class="muted">${esc(e.message || e)}</p>`); return; }
  if (!state.ws) return renderSetup();
  await loadApp();
}
async function boot() {
  let cfg = null;
  try { const r = await fetch("/api/config", { cache: "no-store" }); if (r.ok) cfg = await r.json(); } catch {}
  state.cfg = cfg || {};
  const forceDemo = new URLSearchParams(location.search).has("demo");
  if (!forceDemo && cfg && cfg.supabaseAnonKey && window.supabase) {
    state.sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    const { data } = await state.sb.auth.getSession();
    state.sb.auth.onAuthStateChange((evt, session) => {
      if (evt === "SIGNED_IN" && !state.user) { state.user = session.user; startApp(new SupaStore(state.sb)); }
      if (evt === "SIGNED_OUT") { state.user = null; state.store = null; renderAuth(); }
    });
    if (data.session) { state.user = data.session.user; startApp(new SupaStore(state.sb)); } else renderAuth();
  } else startApp(new LocalStore());
}
window.__flowa = { state, t, analyze, metrics, effectivePlan }; // aide aux tests
const qs = new URLSearchParams(location.search);
if (qs.get("checkout")) setTimeout(() => toast(t(qs.get("checkout") === "success" ? "checkout_ok" : "checkout_cancel")), 800);
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("/sw.js").catch(() => {});
boot();
})();
