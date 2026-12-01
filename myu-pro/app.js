/* MYU Pro International — application de gestion pour professionnelles de la beauté.
   Vanilla JS, sans build. Deux modes de stockage :
   - Supabase (si /api/config renvoie une clé anon) : comptes + données en ligne, RLS par propriétaire ;
   - Démo (sinon) : données enregistrées dans le navigateur de l'appareil. */
(() => {
"use strict";

// ---------- i18n ----------
const I18N = {
  fr: {
    tagline: "Pro International", dashboard: "Accueil", clients: "Clients", services: "Prestations",
    appointments: "Rendez-vous", deposits: "Acomptes", subscription: "Abonnement", settings: "Réglages",
    hello: "Bonjour", today: "Aujourd'hui", week: "Cette semaine", revenue_month: "CA du mois (réalisé)",
    deposits_month: "Acomptes encaissés (mois)", deposits_pending: "Acomptes en attente", total_clients: "Clients",
    next_appts: "Prochains rendez-vous", none_upcoming: "Aucun rendez-vous à venir.", see_all: "Tout voir",
    add: "Ajouter", new_client: "Nouveau client", new_service: "Nouvelle prestation", new_appt: "Nouveau rendez-vous",
    new_deposit: "Nouvel acompte", edit: "Modifier", save: "Enregistrer", cancel: "Annuler", delete: "Supprimer",
    confirm_delete: "Supprimer définitivement cet élément ?", saved: "Enregistré", deleted: "Supprimé",
    search: "Rechercher…", first_name: "Prénom", last_name: "Nom", phone: "Téléphone", email: "E-mail",
    birthday: "Anniversaire", notes: "Notes", name: "Nom", category: "Catégorie", duration: "Durée (min)",
    price: "Prix (€)", deposit: "Acompte (€)", active: "Active (proposée)", inactive: "Inactive",
    client: "Client", service: "Prestation", date: "Date", time: "Heure", status: "Statut",
    deposit_required: "Acompte demandé (€)", amount: "Montant (€)", method: "Moyen", paid_on: "Payé le",
    appointment: "Rendez-vous", none: "— Aucun —", choose: "— Choisir —",
    st_pending: "En attente", st_confirmed: "Confirmé", st_done: "Réalisé", st_cancelled: "Annulé", st_no_show: "Absent",
    dp_pending: "À encaisser", dp_paid: "Encaissé", dp_refunded: "Remboursé",
    m_cash: "Espèces", m_card: "Carte", m_transfer: "Virement", m_online: "Paiement en ligne", m_other: "Autre",
    empty_clients: "Aucun client pour l'instant.", empty_services: "Aucune prestation. Ajoutez votre carte de soins.",
    empty_appts: "Aucun rendez-vous ce jour-là.", empty_deposits: "Aucun acompte enregistré.",
    day: "Jour", upcoming: "À venir", all: "Tous", history: "Historique", no_history: "Pas encore d'historique.",
    record_deposit: "Enregistrer l'acompte", deposit_due: "Acompte dû", deposit_ok: "Acompte réglé",
    plan_name: "MYU Pro — mensuel", per_month: "/ mois", plan_f1: "Clients, prestations et rendez-vous illimités",
    plan_f2: "Suivi des acomptes et du chiffre d'affaires", plan_f3: "Application mobile en français et en anglais",
    plan_f4: "Données sécurisées et sauvegardées", sub_status: "Statut", sub_trial: "Essai gratuit",
    sub_active: "Actif", sub_past_due: "Paiement en retard", sub_canceled: "Résilié", sub_none: "Aucun abonnement",
    start_trial: "Démarrer l'essai gratuit de 14 jours", subscribe: "S'abonner — 19 €/mois", cancel_sub: "Résilier",
    trial_until: "Essai jusqu'au", renews_on: "Renouvellement le",
    payment_soon: "Le paiement en ligne n'est pas encore branché : aucun prélèvement ne sera effectué. L'activation payante sera disponible dès que le prestataire de paiement sera connecté.",
    language: "Langue", business: "Nom de l'institut", data_mode: "Stockage des données",
    mode_demo: "Démo — sur cet appareil", mode_live: "En ligne — Supabase", export: "Exporter mes données (JSON)",
    reset_demo: "Réinitialiser la démo", reset_confirm: "Effacer toutes les données de démo de cet appareil ?",
    logout: "Se déconnecter", login: "Se connecter", signup: "Créer un compte", password: "Mot de passe",
    have_account: "Déjà un compte ? Se connecter", no_account: "Pas de compte ? En créer un",
    check_email: "Compte créé. Vérifiez votre e-mail pour confirmer, puis connectez-vous.",
    auth_error: "Connexion impossible", demo_note: "Mode démo : les données restent sur cet appareil tant que la base en ligne n'est pas activée.",
    required: "Champ obligatoire", min: "min", prev: "Précédent", next: "Suivant", load_error: "Erreur de chargement",
    services_count: "prestations", appts_count: "rendez-vous", quick_actions: "Actions rapides", demo: "Démo",
  },
  en: {
    tagline: "Pro International", dashboard: "Home", clients: "Clients", services: "Services",
    appointments: "Appointments", deposits: "Deposits", subscription: "Subscription", settings: "Settings",
    hello: "Hello", today: "Today", week: "This week", revenue_month: "Revenue this month (completed)",
    deposits_month: "Deposits collected (month)", deposits_pending: "Pending deposits", total_clients: "Clients",
    next_appts: "Upcoming appointments", none_upcoming: "No upcoming appointments.", see_all: "See all",
    add: "Add", new_client: "New client", new_service: "New service", new_appt: "New appointment",
    new_deposit: "New deposit", edit: "Edit", save: "Save", cancel: "Cancel", delete: "Delete",
    confirm_delete: "Permanently delete this item?", saved: "Saved", deleted: "Deleted",
    search: "Search…", first_name: "First name", last_name: "Last name", phone: "Phone", email: "Email",
    birthday: "Birthday", notes: "Notes", name: "Name", category: "Category", duration: "Duration (min)",
    price: "Price (€)", deposit: "Deposit (€)", active: "Active (offered)", inactive: "Inactive",
    client: "Client", service: "Service", date: "Date", time: "Time", status: "Status",
    deposit_required: "Deposit requested (€)", amount: "Amount (€)", method: "Method", paid_on: "Paid on",
    appointment: "Appointment", none: "— None —", choose: "— Select —",
    st_pending: "Pending", st_confirmed: "Confirmed", st_done: "Completed", st_cancelled: "Cancelled", st_no_show: "No-show",
    dp_pending: "To collect", dp_paid: "Collected", dp_refunded: "Refunded",
    m_cash: "Cash", m_card: "Card", m_transfer: "Bank transfer", m_online: "Online payment", m_other: "Other",
    empty_clients: "No clients yet.", empty_services: "No services yet. Add your treatment menu.",
    empty_appts: "No appointments on this day.", empty_deposits: "No deposits recorded.",
    day: "Day", upcoming: "Upcoming", all: "All", history: "History", no_history: "No history yet.",
    record_deposit: "Record deposit", deposit_due: "Deposit due", deposit_ok: "Deposit paid",
    plan_name: "MYU Pro — monthly", per_month: "/ month", plan_f1: "Unlimited clients, services and appointments",
    plan_f2: "Deposit and revenue tracking", plan_f3: "Mobile app in English and French",
    plan_f4: "Secure, backed-up data", sub_status: "Status", sub_trial: "Free trial",
    sub_active: "Active", sub_past_due: "Payment overdue", sub_canceled: "Cancelled", sub_none: "No subscription",
    start_trial: "Start 14-day free trial", subscribe: "Subscribe — €19/month", cancel_sub: "Cancel",
    trial_until: "Trial until", renews_on: "Renews on",
    payment_soon: "Online payment is not connected yet: no charge will be made. Paid activation will be available once the payment provider is connected.",
    language: "Language", business: "Business name", data_mode: "Data storage",
    mode_demo: "Demo — on this device", mode_live: "Online — Supabase", export: "Export my data (JSON)",
    reset_demo: "Reset demo", reset_confirm: "Erase all demo data from this device?",
    logout: "Sign out", login: "Sign in", signup: "Create account", password: "Password",
    have_account: "Already have an account? Sign in", no_account: "No account? Create one",
    check_email: "Account created. Check your email to confirm, then sign in.",
    auth_error: "Unable to sign in", demo_note: "Demo mode: data stays on this device until the online database is enabled.",
    required: "Required field", min: "min", prev: "Previous", next: "Next", load_error: "Loading error",
    services_count: "services", appts_count: "appointments", quick_actions: "Quick actions", demo: "Demo",
  },
};
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
let lang = LS.get("myupro:lang", (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en");
const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.fr[k] || k;

// ---------- utils ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2));
const num = (v) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : 0; };
const locale = () => (lang === "fr" ? "fr-FR" : "en-GB");
const money = (v) => new Intl.NumberFormat(locale(), { style: "currency", currency: "EUR" }).format(num(v));
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fmtDate = (d, opts) => new Date(d).toLocaleDateString(locale(), opts || { weekday: "short", day: "numeric", month: "short" });
const fmtLongDate = (d) => fmtDate(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const initials = (c) => ((c?.first_name || "?")[0] + ((c?.last_name || "")[0] || "")).toUpperCase();
const fullName = (c) => c ? [c.first_name, c.last_name].filter(Boolean).join(" ") : "—";

// ---------- storage ----------
const TABLES = ["clients", "services", "appointments", "deposits", "subscriptions"];
class LocalStore {
  constructor() { this.key = "myupro:demo"; this.data = LS.get(this.key, null) || this.seed(); this.persist(); }
  get live() { return false; }
  seed() {
    const d = { clients: [], services: [], appointments: [], deposits: [], subscriptions: [] };
    const now = new Date().toISOString();
    const s = (name, category, duration_min, price, deposit) => ({ id: uid(), name, category, duration_min, price, deposit, active: true, created_at: now });
    d.services.push(
      s(lang === "fr" ? "Microblading sourcils" : "Microblading brows", "Brows", 150, 250, 50),
      s(lang === "fr" ? "Candy Lips (lèvres)" : "Candy Lips", "Lips", 150, 280, 50),
      s(lang === "fr" ? "Retouche (1 à 2 mois)" : "Touch-up (1–2 months)", "Retouch", 90, 80, 0),
      s(lang === "fr" ? "Soin LED visage" : "LED facial", "Skin", 45, 55, 0));
    const c = (first_name, last_name, phone) => ({ id: uid(), first_name, last_name, phone, email: "", notes: "", created_at: now });
    d.clients.push(c("Amandine", "L.", "+596 696 00 00 01"), c("Rebecca", "M.", "+596 696 00 00 02"), c("Nadia", "P.", "+596 696 00 00 03"));
    const at = (dayOffset, h, ci, si, status) => {
      const x = startOfDay(new Date()); x.setDate(x.getDate() + dayOffset); x.setHours(h, 0, 0, 0);
      const sv = d.services[si];
      return { id: uid(), client_id: d.clients[ci].id, service_id: sv.id, starts_at: x.toISOString(), duration_min: sv.duration_min, price: sv.price, deposit_required: sv.deposit, status, notes: "", created_at: now };
    };
    d.appointments.push(at(0, 10, 0, 0, "confirmed"), at(0, 14, 1, 3, "pending"), at(2, 9, 2, 1, "confirmed"), at(-3, 11, 1, 2, "done"));
    d.deposits.push({ id: uid(), appointment_id: d.appointments[0].id, client_id: d.clients[0].id, amount: 50, method: "card", status: "paid", paid_on: ymd(new Date()), note: "", created_at: now });
    return d;
  }
  persist() { LS.set(this.key, this.data); }
  async list(tb) { return (this.data[tb] || []).map((r) => ({ ...r })); }
  async insert(tb, row) { const r = { ...row, id: uid(), created_at: new Date().toISOString() }; this.data[tb].push(r); this.persist(); return r; }
  async update(tb, id, patch) { const r = this.data[tb].find((x) => x.id === id); if (!r) throw new Error("not found"); Object.assign(r, patch); this.persist(); return { ...r }; }
  async remove(tb, id) {
    this.data[tb] = this.data[tb].filter((x) => x.id !== id);
    // comportement "on delete set null" comme en base
    const nullify = (table, field) => this.data[table].forEach((r) => { if (r[field] === id) r[field] = null; });
    if (tb === "clients") { nullify("appointments", "client_id"); nullify("deposits", "client_id"); }
    if (tb === "services") nullify("appointments", "service_id");
    if (tb === "appointments") nullify("deposits", "appointment_id");
    this.persist();
  }
  reset() { LS.del(this.key); this.data = this.seed(); this.persist(); }
}
class SupaStore {
  constructor(sb) { this.sb = sb; }
  get live() { return true; }
  tb(n) { return "pro_" + n; }
  async list(n) { const { data, error } = await this.sb.from(this.tb(n)).select("*").order("created_at"); if (error) throw error; return data; }
  async insert(n, row) { const { data, error } = await this.sb.from(this.tb(n)).insert(row).select().single(); if (error) throw error; return data; }
  async update(n, id, patch) { const { data, error } = await this.sb.from(this.tb(n)).update(patch).eq("id", id).select().single(); if (error) throw error; return data; }
  async remove(n, id) { const { error } = await this.sb.from(this.tb(n)).delete().eq("id", id); if (error) throw error; }
}

// ---------- state ----------
const state = {
  view: LS.get("myupro:view", "dashboard"), store: null, sb: null, user: null, cfg: null,
  db: { clients: [], services: [], appointments: [], deposits: [], subscriptions: [] },
  apptDay: ymd(new Date()), apptTab: "day", clientQuery: "", depositFilter: "all", authMode: "login",
};
const byId = (tb, id) => state.db[tb].find((r) => r.id === id);
async function reload(tables = TABLES) {
  await Promise.all(tables.map(async (tb) => { state.db[tb] = await state.store.list(tb); }));
}

// ---------- icons ----------
const ICONS = {
  dashboard: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  appointments: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clients: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.6c1.9.7 3.1 2.5 3.5 5.4"/>',
  services: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  deposits: '<rect x="2.5" y="6" width="19" height="13" rx="2"/><path d="M2.5 10.5h19M6.5 15h4"/>',
  subscription: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
const NAV = ["dashboard", "appointments", "clients", "services", "deposits", "subscription", "settings"];
const NAV_MOBILE = ["dashboard", "appointments", "clients", "deposits", "settings"];

// ---------- rendering ----------
const $app = document.getElementById("app");
function shell(content) {
  const live = state.store.live;
  const business = LS.get("myupro:business", "");
  return `
  <header class="top"><div class="top-in">
    <div class="brand"><b>MYU</b><span>${t("tagline")}</span></div>
    <div class="sp"></div>
    <span class="mode ${live ? "live" : ""}" title="${esc(t("data_mode"))}">${live ? "● Live" : t("demo")}</span>
    <button class="pill" data-action="lang">${lang === "fr" ? "EN" : "FR"}</button>
  </div></header>
  <div class="shell">
    <aside class="side">${NAV.map((v) => `<button class="${state.view === v ? "on" : ""}" data-nav="${v}">${icon(v)}<span>${t(v)}</span></button>`).join("")}</aside>
    <main id="main">${business && state.view === "dashboard" ? `<p class="muted small" style="margin:0 0 4px">${esc(business)}</p>` : ""}${content}</main>
  </div>
  <nav class="bottom">${NAV_MOBILE.map((v) => `<button class="${state.view === v || (v === "settings" && ["services", "subscription"].includes(state.view)) ? "on" : ""}" data-nav="${v}">${icon(v)}<span>${t(v)}</span></button>`).join("")}</nav>`;
}
function head(n, title, btn) {
  return `<div class="section-head"><div><div class="num">${n}</div><h1>${esc(title)}</h1></div>${btn || ""}</div>`;
}
const badge = (cls, label) => `<span class="badge b-${esc(cls)}">${esc(label)}</span>`;

function depositsFor(apptId) { return state.db.deposits.filter((d) => d.appointment_id === apptId); }
function depositPaid(a) { return depositsFor(a.id).filter((d) => d.status === "paid").reduce((s, d) => s + num(d.amount), 0); }

function apptRow(a, showDate) {
  const c = byId("clients", a.client_id), s = byId("services", a.service_id), d = new Date(a.starts_at);
  const need = num(a.deposit_required), paid = depositPaid(a);
  const dep = need > 0 && !["cancelled", "no_show"].includes(a.status)
    ? (paid >= need ? `<div class="small" style="color:var(--ok)">${t("deposit_ok")}</div>` : `<div class="small" style="color:var(--warn)">${t("deposit_due")} ${money(need - paid)}</div>`) : "";
  return `<button class="row" data-edit="appointments" data-id="${a.id}">
    <div class="time">${hm(d)}</div>
    <div class="main"><div class="t">${esc(fullName(c))}</div><div class="s">${showDate ? esc(fmtDate(d)) + " · " : ""}${esc(s ? s.name : "—")} · ${a.duration_min} ${t("min")}</div></div>
    <div class="r">${badge(a.status, t("st_" + a.status))}<div style="margin-top:4px">${money(a.price)}</div>${dep}</div>
  </button>`;
}

function viewDashboard() {
  const now = new Date(), today = ymd(now), ws = startOfDay(now), we = addDays(ws, 7);
  const ms = new Date(now.getFullYear(), now.getMonth(), 1), me = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const A = state.db.appointments, D = state.db.deposits;
  const active = (a) => !["cancelled", "no_show"].includes(a.status);
  const todayCount = A.filter((a) => active(a) && ymd(new Date(a.starts_at)) === today).length;
  const weekCount = A.filter((a) => { const d = new Date(a.starts_at); return active(a) && d >= ws && d < we; }).length;
  const revenue = A.filter((a) => { const d = new Date(a.starts_at); return a.status === "done" && d >= ms && d < me; }).reduce((s, a) => s + num(a.price), 0);
  const depMonth = D.filter((d) => d.status === "paid" && d.paid_on && new Date(d.paid_on + "T12:00") >= ms && new Date(d.paid_on + "T12:00") < me).reduce((s, d) => s + num(d.amount), 0);
  const depPending = D.filter((d) => d.status === "pending").reduce((s, d) => s + num(d.amount), 0);
  const upcoming = A.filter((a) => active(a) && new Date(a.starts_at) >= startOfDay(now)).sort((a, b) => a.starts_at.localeCompare(b.starts_at)).slice(0, 6);
  const k = (l, v) => `<div class="card kpi"><div class="l">${esc(l)}</div><div class="v">${v}</div></div>`;
  return head("01", `${t("hello")}`, `<button class="btn" data-new="appointments">+ ${t("new_appt")}</button>`) +
    `<p class="muted" style="margin:-8px 0 16px">${esc(fmtLongDate(now))}</p>` +
    `<div class="grid kpis">${k(t("today"), todayCount)}${k(t("week"), weekCount)}${k(t("total_clients"), state.db.clients.length)}${k(t("revenue_month"), money(revenue))}${k(t("deposits_month"), money(depMonth))}${k(t("deposits_pending"), money(depPending))}</div>` +
    `<div class="section-head" style="margin-top:26px"><h2>${t("next_appts")}</h2><button class="btn ghost" data-nav="appointments">${t("see_all")}</button></div>` +
    (upcoming.length ? `<div class="list">${upcoming.map((a) => apptRow(a, true)).join("")}</div>` : `<div class="empty">${t("none_upcoming")}</div>`) +
    `<div class="section-head" style="margin-top:26px"><h2>${t("quick_actions")}</h2></div>
     <div class="toolbar"><button class="btn ghost" data-new="clients">+ ${t("new_client")}</button><button class="btn ghost" data-new="services">+ ${t("new_service")}</button><button class="btn ghost" data-new="deposits">+ ${t("new_deposit")}</button><button class="btn ghost" data-nav="services">${t("services")}</button><button class="btn ghost" data-nav="subscription">${t("subscription")}</button></div>`;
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
      <h3 style="margin:0 0 10px">${esc(fmtLongDate(state.apptDay + "T12:00"))}</h3>` : "";
  return head("02", t("appointments"), `<button class="btn" data-new="appointments">+ ${t("add")}</button>`) +
    `<div class="tabs" style="margin-bottom:14px">${tab("day", t("day"))}${tab("upcoming", t("upcoming"))}${tab("all", t("all"))}</div>` + dayBar +
    (list.length ? `<div class="list">${list.map((a) => apptRow(a, state.apptTab !== "day")).join("")}</div>` : `<div class="empty">${t("empty_appts")}</div>`);
}

function viewClients() {
  const q = state.clientQuery.trim().toLowerCase();
  const list = state.db.clients.filter((c) => !q || [c.first_name, c.last_name, c.phone, c.email].join(" ").toLowerCase().includes(q))
    .sort((a, b) => fullName(a).localeCompare(fullName(b)));
  return head("03", t("clients"), `<button class="btn" data-new="clients">+ ${t("add")}</button>`) +
    `<div class="toolbar"><input class="search" type="search" placeholder="${esc(t("search"))}" value="${esc(state.clientQuery)}" data-clientsearch></div>` +
    (list.length ? `<div class="list">${list.map((c) => {
      const n = state.db.appointments.filter((a) => a.client_id === c.id).length;
      return `<button class="row" data-edit="clients" data-id="${c.id}"><div class="avatar">${esc(initials(c))}</div>
        <div class="main"><div class="t">${esc(fullName(c))}</div><div class="s">${esc(c.phone || c.email || "")}</div></div>
        <div class="r muted">${n} ${t("appts_count")}</div></button>`;
    }).join("")}</div>` : `<div class="empty">${t("empty_clients")}</div>`);
}

function viewServices() {
  const list = state.db.services.slice().sort((a, b) => (a.category || "").localeCompare(b.category || "") || a.name.localeCompare(b.name));
  return head("04", t("services"), `<button class="btn" data-new="services">+ ${t("add")}</button>`) +
    (list.length ? `<div class="list">${list.map((s) => `<button class="row" data-edit="services" data-id="${s.id}">
      <div class="main"><div class="t">${esc(s.name)}</div><div class="s">${esc(s.category || "")}${s.category ? " · " : ""}${s.duration_min} ${t("min")}${num(s.deposit) ? " · " + t("deposit") .replace(" (€)", "") + " " + money(s.deposit) : ""}</div></div>
      <div class="r"><div style="font-family:var(--serif);font-size:18px">${money(s.price)}</div>${s.active ? "" : badge("cancelled", t("inactive"))}</div></button>`).join("")}</div>` : `<div class="empty">${t("empty_services")}</div>`);
}

function viewDeposits() {
  const D = state.db.deposits.filter((d) => state.depositFilter === "all" || d.status === state.depositFilter)
    .sort((a, b) => (b.paid_on || b.created_at || "").localeCompare(a.paid_on || a.created_at || ""));
  const sum = (st) => state.db.deposits.filter((d) => d.status === st).reduce((s, d) => s + num(d.amount), 0);
  const tab = (k, l) => `<button class="pill ${state.depositFilter === k ? "on" : ""}" data-depfilter="${k}">${l}</button>`;
  return head("05", t("deposits"), `<button class="btn" data-new="deposits">+ ${t("add")}</button>`) +
    `<div class="grid kpis" style="margin-bottom:16px"><div class="card kpi"><div class="l">${t("dp_paid")}</div><div class="v">${money(sum("paid"))}</div></div><div class="card kpi"><div class="l">${t("dp_pending")}</div><div class="v">${money(sum("pending"))}</div></div><div class="card kpi"><div class="l">${t("dp_refunded")}</div><div class="v">${money(sum("refunded"))}</div></div></div>` +
    `<div class="tabs" style="margin-bottom:14px">${tab("all", t("all"))}${tab("pending", t("dp_pending"))}${tab("paid", t("dp_paid"))}${tab("refunded", t("dp_refunded"))}</div>` +
    (D.length ? `<div class="list">${D.map((d) => {
      const c = byId("clients", d.client_id), a = byId("appointments", d.appointment_id);
      return `<button class="row" data-edit="deposits" data-id="${d.id}"><div class="avatar">${esc(initials(c))}</div>
        <div class="main"><div class="t">${esc(fullName(c))}</div><div class="s">${esc(t("m_" + d.method))}${d.paid_on ? " · " + esc(fmtDate(d.paid_on + "T12:00")) : ""}${a ? " · RDV " + esc(fmtDate(a.starts_at)) : ""}</div></div>
        <div class="r"><div style="font-family:var(--serif);font-size:18px">${money(d.amount)}</div>${badge(d.status, t("dp_" + d.status))}</div></button>`;
    }).join("")}</div>` : `<div class="empty">${t("empty_deposits")}</div>`);
}

function currentSub() { return state.db.subscriptions[0] || null; }
function viewSubscription() {
  const s = currentSub(), price = state.cfg?.subscriptionPrice || 19;
  const status = s ? s.status : null;
  const info = s ? `<p style="margin:10px 0 0">${t("sub_status")} : ${badge(status, t("sub_" + status))}</p>
      ${s.trial_ends && status === "trial" ? `<p class="muted small">${t("trial_until")} ${esc(fmtLongDate(s.trial_ends + "T12:00"))}</p>` : ""}
      ${s.current_period_end && status === "active" ? `<p class="muted small">${t("renews_on")} ${esc(fmtLongDate(s.current_period_end + "T12:00"))}</p>` : ""}` : `<p class="muted" style="margin:10px 0 0">${t("sub_none")}</p>`;
  const actions = [];
  if (!s || status === "canceled") actions.push(`<button class="btn" data-action="trial">${t("start_trial")}</button>`);
  if (status !== "active") actions.push(`<button class="btn ghost" data-action="subscribe">${t("subscribe")}</button>`);
  if (s && status !== "canceled") actions.push(`<button class="btn danger" data-action="cancelsub">${t("cancel_sub")}</button>`);
  return head("06", t("subscription")) +
    `<div class="card plan"><div class="num gold small" style="letter-spacing:.2em">MYU PRO</div><h2 style="margin:6px 0 12px">${t("plan_name")}</h2>
      <div class="price">${price} €<small> ${t("per_month")}</small></div>
      <ul><li>${t("plan_f1")}</li><li>${t("plan_f2")}</li><li>${t("plan_f3")}</li><li>${t("plan_f4")}</li></ul>
      ${info}<div class="toolbar" style="margin-top:16px">${actions.join("")}</div>
      <p class="notice">${t("payment_soon")}</p></div>`;
}

function viewSettings() {
  const live = state.store.live;
  return head("07", t("settings")) +
    `<div class="card"><div class="field"><label>${t("language")}</label><div class="tabs"><button class="pill ${lang === "fr" ? "on" : ""}" data-setlang="fr">Français</button><button class="pill ${lang === "en" ? "on" : ""}" data-setlang="en">English</button></div></div>
      <div class="field"><label for="biz">${t("business")}</label><input id="biz" value="${esc(LS.get("myupro:business", ""))}" data-business placeholder="MYU Beauty Studio"></div>
      <div class="field"><label>${t("data_mode")}</label><div>${live ? `<span class="mode live">${t("mode_live")}</span> <span class="muted small">${esc(state.user?.email || "")}</span>` : `<span class="mode">${t("mode_demo")}</span><p class="notice" style="margin-top:10px">${t("demo_note")}</p>`}</div></div>
      <div class="toolbar"><button class="btn ghost" data-nav="services">${t("services")}</button><button class="btn ghost" data-nav="subscription">${t("subscription")}</button><button class="btn ghost" data-action="export">${t("export")}</button>
      ${live ? `<button class="btn danger" data-action="logout">${t("logout")}</button>` : `<button class="btn danger" data-action="resetdemo">${t("reset_demo")}</button>`}</div></div>
      <p class="muted small" style="margin-top:18px">MYU Pro International · v1.0</p>`;
}

const VIEWS = { dashboard: viewDashboard, appointments: viewAppointments, clients: viewClients, services: viewServices, deposits: viewDeposits, subscription: viewSubscription, settings: viewSettings };
function render() {
  if (!VIEWS[state.view]) state.view = "dashboard";
  document.documentElement.lang = lang;
  $app.innerHTML = shell(VIEWS[state.view]());
}

// ---------- forms ----------
const opt = (v, l, sel) => `<option value="${esc(v)}" ${String(sel ?? "") === String(v) ? "selected" : ""}>${esc(l)}</option>`;
function fieldHTML(f, r) {
  const v = r[f.name] ?? f.default ?? "";
  const req = f.required ? "required" : "";
  let input;
  if (f.type === "textarea") input = `<textarea name="${f.name}" id="f_${f.name}">${esc(v)}</textarea>`;
  else if (f.type === "select") input = `<select name="${f.name}" id="f_${f.name}" ${req}>${f.options().map(([ov, ol]) => opt(ov, ol, v)).join("")}</select>`;
  else if (f.type === "checkbox") return `<div class="field"><label class="check"><input type="checkbox" name="${f.name}" ${v ? "checked" : ""}> ${esc(t(f.label))}</label></div>`;
  else input = `<input type="${f.type || "text"}" name="${f.name}" id="f_${f.name}" value="${esc(v)}" ${req} ${f.type === "number" ? 'step="0.01" min="0" inputmode="decimal"' : ""}>`;
  return `<div class="field"><label for="f_${f.name}">${esc(t(f.label))}${f.required ? " *" : ""}</label>${input}</div>`;
}
const clientOpts = (blank) => () => [["", t(blank)], ...state.db.clients.slice().sort((a, b) => fullName(a).localeCompare(fullName(b))).map((c) => [c.id, fullName(c)])];
const FORMS = {
  clients: { title: ["new_client", "clients"], fields: [
    { row: [{ name: "first_name", label: "first_name", required: true }, { name: "last_name", label: "last_name" }] },
    { row: [{ name: "phone", label: "phone", type: "tel" }, { name: "email", label: "email", type: "email" }] },
    { name: "birthday", label: "birthday", type: "date" }, { name: "notes", label: "notes", type: "textarea" }] },
  services: { title: ["new_service", "services"], fields: [
    { name: "name", label: "name", required: true }, { name: "category", label: "category" },
    { row: [{ name: "duration_min", label: "duration", type: "number", default: 60, required: true }, { name: "price", label: "price", type: "number", default: 0, required: true }] },
    { name: "deposit", label: "deposit", type: "number", default: 0 }, { name: "active", label: "active", type: "checkbox", default: true }] },
  appointments: { title: ["new_appt", "appointments"], fields: [
    { name: "client_id", label: "client", type: "select", required: true, options: clientOpts("choose") },
    { name: "service_id", label: "service", type: "select", options: () => [["", t("choose")], ...state.db.services.filter((s) => s.active !== false).map((s) => [s.id, `${s.name} — ${money(s.price)}`])] },
    { row: [{ name: "_date", label: "date", type: "date", required: true }, { name: "_time", label: "time", type: "time", required: true }] },
    { row: [{ name: "duration_min", label: "duration", type: "number", default: 60, required: true }, { name: "price", label: "price", type: "number", default: 0 }] },
    { row: [{ name: "deposit_required", label: "deposit_required", type: "number", default: 0 }, { name: "status", label: "status", type: "select", default: "pending", options: () => ["pending", "confirmed", "done", "cancelled", "no_show"].map((s) => [s, t("st_" + s)]) }] },
    { name: "notes", label: "notes", type: "textarea" }] },
  deposits: { title: ["new_deposit", "deposits"], fields: [
    { name: "client_id", label: "client", type: "select", required: true, options: clientOpts("choose") },
    { name: "appointment_id", label: "appointment", type: "select", options: () => [["", t("none")], ...state.db.appointments.slice().sort((a, b) => b.starts_at.localeCompare(a.starts_at)).map((a) => [a.id, `${fmtDate(a.starts_at)} ${hm(new Date(a.starts_at))} — ${fullName(byId("clients", a.client_id))}`])] },
    { row: [{ name: "amount", label: "amount", type: "number", required: true }, { name: "method", label: "method", type: "select", default: "card", options: () => ["card", "cash", "transfer", "online", "other"].map((m) => [m, t("m_" + m)]) }] },
    { row: [{ name: "status", label: "status", type: "select", default: "paid", options: () => ["pending", "paid", "refunded"].map((s) => [s, t("dp_" + s)]) }, { name: "paid_on", label: "paid_on", type: "date" }] },
    { name: "note", label: "notes", type: "textarea" }] },
};

function historyHTML(tb, r) {
  if (tb === "clients" && r.id) {
    const ap = state.db.appointments.filter((a) => a.client_id === r.id).sort((a, b) => b.starts_at.localeCompare(a.starts_at));
    const dp = state.db.deposits.filter((d) => d.client_id === r.id);
    const total = ap.filter((a) => a.status === "done").reduce((s, a) => s + num(a.price), 0);
    return `<div style="margin-top:18px"><h3>${t("history")}</h3><p class="muted small">${ap.length} ${t("appts_count")} · ${money(total)} · ${t("deposits")} ${money(dp.filter((d) => d.status === "paid").reduce((s, d) => s + num(d.amount), 0))}</p>
      ${ap.length ? `<div class="list">${ap.map((a) => apptRow(a, true)).join("")}</div>` : `<p class="muted">${t("no_history")}</p>`}</div>`;
  }
  if (tb === "appointments" && r.id) {
    const dp = depositsFor(r.id);
    return `<div style="margin-top:18px"><h3>${t("deposits")}</h3>
      ${dp.length ? `<div class="list">${dp.map((d) => `<div class="row" style="cursor:default"><div class="main"><div class="t">${money(d.amount)}</div><div class="s">${esc(t("m_" + d.method))}${d.paid_on ? " · " + esc(fmtDate(d.paid_on + "T12:00")) : ""}</div></div>${badge(d.status, t("dp_" + d.status))}</div>`).join("")}</div>` : `<p class="muted small">—</p>`}
      <div class="toolbar" style="margin-top:10px"><button type="button" class="btn ghost" data-depositfor="${r.id}">+ ${t("record_deposit")}</button></div></div>`;
  }
  return "";
}

let modalCtx = null;
function openForm(tb, id, preset) {
  const def = FORMS[tb];
  let r = id ? { ...byId(tb, id) } : { ...(preset || {}) };
  if (tb === "appointments") {
    const d = r.starts_at ? new Date(r.starts_at) : (() => { const x = new Date(state.apptDay + "T09:00"); if (state.view !== "appointments") { const n = new Date(); n.setMinutes(0, 0, 0); n.setHours(n.getHours() + 1); return n; } return x; })();
    r._date = ymd(d); r._time = hm(d);
  }
  if (tb === "deposits" && !id && !r.paid_on) r.paid_on = ymd(new Date());
  modalCtx = { tb, id };
  const body = def.fields.map((f) => f.row ? `<div class="two">${f.row.map((x) => fieldHTML(x, r)).join("")}</div>` : fieldHTML(f, r)).join("");
  const el = document.createElement("div");
  el.className = "modal"; el.id = "modal";
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-head"><h2>${esc(id ? t("edit") + " · " + t(def.title[1]).toLowerCase() : t(def.title[0]))}</h2><button class="x" data-close aria-label="${t("cancel")}">×</button></div>
    <form id="form" novalidate>${body}<p class="small" id="formerr" style="color:var(--bad)"></p>
    <div class="actions">${id ? `<button type="button" class="btn danger" data-delete>${t("delete")}</button>` : ""}<span class="sp"></span><button type="button" class="btn ghost" data-close>${t("cancel")}</button><button type="submit" class="btn">${t("save")}</button></div></form>
    ${historyHTML(tb, r)}</div>`;
  document.body.appendChild(el);
  if (tb === "appointments") {
    el.querySelector('[name="service_id"]').addEventListener("change", (e) => {
      const s = byId("services", e.target.value); if (!s) return;
      el.querySelector('[name="duration_min"]').value = s.duration_min;
      el.querySelector('[name="price"]').value = s.price;
      el.querySelector('[name="deposit_required"]').value = s.deposit || 0;
    });
  }
  const first = el.querySelector("input,select,textarea"); if (first && !("ontouchstart" in window)) first.focus();
}
function closeModal() { const m = document.getElementById("modal"); if (m) m.remove(); modalCtx = null; }

function collect(tb, form) {
  const def = FORMS[tb], out = {}, flat = def.fields.flatMap((f) => f.row || [f]);
  for (const f of flat) {
    const el = form.elements[f.name];
    if (f.type === "checkbox") { out[f.name] = el.checked; continue; }
    let v = el.value.trim();
    if (f.required && !v) throw new Error(`${t(f.label)} : ${t("required")}`);
    if (f.type === "number") v = v === "" ? 0 : num(v);
    else if (v === "") v = null;
    out[f.name] = v;
  }
  if (tb === "appointments") {
    out.starts_at = new Date(`${out._date}T${out._time}`).toISOString(); delete out._date; delete out._time;
    out.duration_min = Math.max(5, Math.round(out.duration_min || 60));
  }
  if (tb === "services") out.duration_min = Math.max(5, Math.round(out.duration_min || 60));
  return out;
}

async function saveForm(form) {
  const { tb, id } = modalCtx; const err = form.querySelector("#formerr");
  let row; try { row = collect(tb, form); } catch (e) { err.textContent = e.message; return; }
  const btn = form.querySelector('[type="submit"]'); btn.disabled = true;
  try {
    if (id) await state.store.update(tb, id, row); else await state.store.insert(tb, row);
    await reload([tb]); closeModal(); render(); toast(t("saved"));
  } catch (e) { err.textContent = e.message || String(e); btn.disabled = false; }
}

function toast(msg) {
  const el = document.createElement("div"); el.className = "toast"; el.textContent = msg; document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

// ---------- subscription actions ----------
async function subAction(kind) {
  const s = currentSub();
  try {
    if (kind === "trial") {
      const patch = { plan: "pro_monthly", price: 19, currency: "EUR", status: "trial", trial_ends: ymd(addDays(new Date(), 14)) };
      if (s) await state.store.update("subscriptions", s.id, patch); else await state.store.insert("subscriptions", patch);
    } else if (kind === "cancelsub") {
      if (!s || !confirm(t("cancel_sub") + " ?")) return;
      await state.store.update("subscriptions", s.id, { status: "canceled" });
    } else if (kind === "subscribe") {
      alert(t("payment_soon")); return; // aucun paiement tant que le prestataire n'est pas branché
    }
    await reload(["subscriptions"]); render(); toast(t("saved"));
  } catch (e) { alert(e.message || e); }
}

// ---------- events ----------
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-nav],[data-new],[data-edit],[data-action],[data-close],[data-delete],[data-appttab],[data-day],[data-depfilter],[data-setlang],[data-depositfor],[data-authmode]");
  if (!el) { if (e.target.id === "modal") closeModal(); return; }
  const d = el.dataset;
  if (d.nav) { state.view = d.nav; LS.set("myupro:view", d.nav); closeModal(); render(); window.scrollTo(0, 0); }
  else if (d.new) openForm(d.new);
  else if (d.edit) { closeModal(); openForm(d.edit, d.id); }
  else if (d.close !== undefined) closeModal();
  else if (d.delete !== undefined) {
    if (!confirm(t("confirm_delete"))) return;
    const { tb, id } = modalCtx;
    try { await state.store.remove(tb, id); await reload(); closeModal(); render(); toast(t("deleted")); } catch (er) { alert(er.message || er); }
  }
  else if (d.appttab) { state.apptTab = d.appttab; render(); }
  else if (d.day !== undefined) { state.apptDay = d.day === "0" ? ymd(new Date()) : ymd(addDays(new Date(state.apptDay + "T12:00"), +d.day)); render(); }
  else if (d.depfilter) { state.depositFilter = d.depfilter; render(); }
  else if (d.setlang) { setLang(d.setlang); }
  else if (d.depositfor) {
    const a = byId("appointments", d.depositfor); const paid = depositPaid(a);
    closeModal(); openForm("deposits", null, { appointment_id: a.id, client_id: a.client_id, amount: Math.max(0, num(a.deposit_required) - paid) || "", status: "paid", method: "card" });
  }
  else if (d.authmode) { state.authMode = d.authmode; renderAuth(); }
  else if (d.action) {
    const a = d.action;
    if (a === "lang") setLang(lang === "fr" ? "en" : "fr");
    else if (["trial", "subscribe", "cancelsub"].includes(a)) subAction(a);
    else if (a === "export") exportData();
    else if (a === "resetdemo") { if (confirm(t("reset_confirm"))) { state.store.reset(); await reload(); render(); toast(t("saved")); } }
    else if (a === "logout") { await state.sb.auth.signOut(); location.reload(); }
  }
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "form") { e.preventDefault(); saveForm(e.target); }
  if (e.target.id === "authform") { e.preventDefault(); doAuth(e.target); }
});
document.addEventListener("input", (e) => {
  if (e.target.matches("[data-clientsearch]")) {
    state.clientQuery = e.target.value; const pos = e.target.selectionStart; render();
    const s = document.querySelector("[data-clientsearch]"); s.focus(); try { s.setSelectionRange(pos, pos); } catch {}
  }
  if (e.target.matches("[data-business]")) LS.set("myupro:business", e.target.value);
});
document.addEventListener("change", (e) => {
  if (e.target.matches("[data-dayinput]") && e.target.value) { state.apptDay = e.target.value; render(); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

function setLang(l) { lang = l; LS.set("myupro:lang", l); if (state.store) render(); else renderAuth(); }
function exportData() {
  const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), ...state.db }, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `myu-pro-export-${ymd(new Date())}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- auth (Supabase) ----------
function renderAuth(msg, isErr) {
  const signup = state.authMode === "signup";
  $app.innerHTML = `<div class="auth"><div class="card">
    <div style="display:flex;justify-content:space-between;align-items:start"><div class="brand"><b style="font-size:34px">MYU</b><span>${t("tagline")}</span></div><button class="pill" data-action="lang">${lang === "fr" ? "EN" : "FR"}</button></div>
    <div class="rule"></div><h2 style="margin-bottom:16px">${signup ? t("signup") : t("login")}</h2>
    <form id="authform"><div class="field"><label for="ae">${t("email")}</label><input id="ae" name="email" type="email" autocomplete="email" required></div>
    <div class="field"><label for="ap">${t("password")}</label><input id="ap" name="password" type="password" minlength="6" autocomplete="${signup ? "new-password" : "current-password"}" required></div>
    ${msg ? `<p class="small" style="color:${isErr ? "var(--bad)" : "var(--ok)"}">${esc(msg)}</p>` : ""}
    <button class="btn" style="width:100%" type="submit">${signup ? t("signup") : t("login")}</button></form>
    <p style="text-align:center;margin:16px 0 0"><button class="pill" data-authmode="${signup ? "login" : "signup"}" style="border:0">${signup ? t("have_account") : t("no_account")}</button></p>
  </div></div>`;
}
async function doAuth(form) {
  const email = form.email.value.trim(), password = form.password.value;
  try {
    if (state.authMode === "signup") {
      const { data, error } = await state.sb.auth.signUp({ email, password }); if (error) throw error;
      if (!data.session) { state.authMode = "login"; return renderAuth(t("check_email")); }
    } else {
      const { error } = await state.sb.auth.signInWithPassword({ email, password }); if (error) throw error;
    }
  } catch (e) { renderAuth(`${t("auth_error")} : ${e.message || e}`, true); }
}

// ---------- boot ----------
async function startApp(store) {
  state.store = store;
  try { await reload(); } catch (e) { $app.innerHTML = `<div class="auth"><div class="card"><h2>${t("load_error")}</h2><p class="muted">${esc(e.message || e)}</p></div></div>`; return; }
  render();
}
async function boot() {
  let cfg = null;
  try { const r = await fetch("/api/config", { cache: "no-store" }); if (r.ok) cfg = await r.json(); } catch {}
  state.cfg = cfg || { subscriptionPrice: 19 };
  if (cfg && cfg.supabaseAnonKey && window.supabase) {
    state.sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    const { data } = await state.sb.auth.getSession();
    state.sb.auth.onAuthStateChange((evt, session) => {
      if (evt === "SIGNED_IN" && !state.user) { state.user = session.user; startApp(new SupaStore(state.sb)); }
      if (evt === "SIGNED_OUT") { state.user = null; state.store = null; renderAuth(); }
    });
    if (data.session) { state.user = data.session.user; startApp(new SupaStore(state.sb)); }
    else renderAuth();
  } else {
    startApp(new LocalStore());
  }
}
window.__myupro = { state, t }; // aide aux tests
boot();
})();
