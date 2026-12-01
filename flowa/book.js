/* FLOWA — page publique de réservation en ligne (/r/<adresse>).
   Les créneaux sont calculés dans le fuseau horaire de l'établissement ; la base revérifie
   horaires et chevauchements au moment de la réservation (fonction flowa_public_book).
   Aucun paiement n'est encaissé ici : l'acompte éventuel est seulement annoncé. */
(() => {
"use strict";
const T = {
  fr: { choose_service: "Choisissez une prestation", choose_slot: "Choisissez un créneau", your_details: "Vos coordonnées",
    first_name: "Prénom", last_name: "Nom", phone: "Téléphone", email: "E-mail", note: "Message (facultatif)", back: "Retour",
    confirm: "Confirmer la demande", min: "min", deposit: "Acompte demandé", no_slot: "Aucun créneau disponible ce jour-là.",
    consent: "J'accepte que mes coordonnées soient utilisées pour gérer ce rendez-vous.", required: "Merci de remplir les champs obligatoires et d'accepter l'utilisation de vos coordonnées.",
    done_t: "Demande envoyée ✨", done_p: (d, s) => `Votre demande pour « ${s} » le ${d} a bien été transmise. L'établissement vous confirmera le rendez-vous rapidement.`,
    deposit_info: (v) => `Un acompte de ${v} vous sera demandé pour confirmer le rendez-vous.`, tz: "Heures affichées dans le fuseau de l'établissement",
    not_found: "Cette page de réservation n'existe pas ou n'est pas active.", error: "Réservation impossible", taken: "Ce créneau vient d'être pris, merci d'en choisir un autre.",
    powered: "Réservation propulsée par", another: "Faire une autre demande" },
  en: { choose_service: "Choose a service", choose_slot: "Choose a time", your_details: "Your details",
    first_name: "First name", last_name: "Last name", phone: "Phone", email: "Email", note: "Message (optional)", back: "Back",
    confirm: "Send booking request", min: "min", deposit: "Deposit requested", no_slot: "No times available on this day.",
    consent: "I agree that my details are used to manage this appointment.", required: "Please fill in the required fields and accept the use of your details.",
    done_t: "Request sent ✨", done_p: (d, s) => `Your request for “${s}” on ${d} has been sent. The business will confirm your appointment shortly.`,
    deposit_info: (v) => `A ${v} deposit will be requested to confirm the appointment.`, tz: "Times shown in the business's time zone",
    not_found: "This booking page doesn't exist or isn't active.", error: "Booking failed", taken: "This time was just taken, please choose another one.",
    powered: "Booking powered by", another: "Make another request" },
};
let lang = (() => { try { const v = JSON.parse(localStorage.getItem("flowa:lang")); if (v) return v; } catch {} return (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en"; })();
const t = (k) => T[lang][k] ?? T.fr[k];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const $ = document.getElementById("book");
const slug = decodeURIComponent((location.pathname.match(/\/r\/([^/?#]+)/) || [])[1] || new URLSearchParams(location.search).get("s") || "");

// ---------- fuseaux horaires ----------
function partsIn(date, tz) {
  const p = {}; new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short" })
    .formatToParts(date).forEach((x) => (p[x.type] = x.value));
  return p;
}
const offsetMin = (date, tz) => { const p = partsIn(date, tz); return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - date.getTime()) / 60000; };
function zonedToUtc(ymd, hm, tz) { // heure murale de l'établissement -> instant UTC
  const guess = new Date(`${ymd}T${hm}:00Z`); let d = new Date(guess.getTime() - offsetMin(guess, tz) * 60000);
  d = new Date(guess.getTime() - offsetMin(d, tz) * 60000); return d;
}
const ymdIn = (date, tz) => { const p = partsIn(date, tz); return `${p.year}-${p.month}-${p.day}`; };
const hmIn = (date, tz) => { const p = partsIn(date, tz); return `${pad(+p.hour % 24)}:${p.minute}`; };
const toMin = (hm) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

// ---------- sources de données ----------
let api = null;
async function makeApi() {
  let cfg = null; try { const r = await fetch("/api/config", { cache: "no-store" }); if (r.ok) cfg = await r.json(); } catch {}
  if (cfg && cfg.supabaseAnonKey && window.supabase) {
    const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: false } });
    return {
      async load() { const { data, error } = await sb.rpc("flowa_public_workspace", { p_slug: slug }); if (error) throw error; return data; },
      async book(b) { const { data, error } = await sb.rpc("flowa_public_book", { p_slug: slug, p_service_id: b.service_id, p_starts_at: b.starts_at, p_first_name: b.first_name, p_last_name: b.last_name, p_phone: b.phone, p_email: b.email, p_note: b.note }); if (error) throw error; return data; },
    };
  }
  // Démo : établissement enregistré dans ce navigateur (même appareil que l'application de démonstration)
  const KEY = "flowa:demo";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  return {
    async load() {
      const d = read(); if (!d || !d.workspace || !d.workspace.booking_enabled || (slug !== d.workspace.slug && slug !== "demo")) return null;
      const w = d.workspace, now = Date.now();
      return { name: w.name, currency: w.currency, language: w.language, timezone: w.timezone, hours: w.hours, booking_note: w.booking_note,
        services: d.services.filter((s) => s.active !== false).map(({ id, name, category, duration_min, price, deposit }) => ({ id, name, category, duration_min, price, deposit })),
        busy: d.appointments.filter((a) => ["pending", "confirmed"].includes(a.status) && new Date(a.starts_at).getTime() > now - 864e5).map((a) => ({ starts_at: a.starts_at, duration_min: a.duration_min })) };
    },
    async book(b) {
      const d = read(), w = d.workspace, s = d.services.find((x) => x.id === b.service_id);
      const start = new Date(b.starts_at).getTime(), end = start + s.duration_min * 60000;
      if (d.appointments.some((a) => ["pending", "confirmed"].includes(a.status) && start < new Date(a.starts_at).getTime() + a.duration_min * 60000 && new Date(a.starts_at).getTime() < end)) throw new Error("slot_taken");
      const id = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)), iso = new Date().toISOString();
      let c = d.clients.find((x) => (b.phone && x.phone === b.phone) || (b.email && x.email && x.email.toLowerCase() === b.email.toLowerCase()));
      if (!c) { c = { id: id(), first_name: b.first_name, last_name: b.last_name, phone: b.phone, email: b.email, notes: "", extra: {}, created_at: iso }; d.clients.push(c); }
      d.appointments.push({ id: id(), client_id: c.id, service_id: s.id, starts_at: b.starts_at, duration_min: s.duration_min, price: s.price, deposit_required: s.deposit || 0, status: "pending", notes: b.note || "", extra: { source: "online" }, created_at: iso });
      localStorage.setItem(KEY, JSON.stringify(d)); return { ok: true, workspace: w.name };
    },
  };
}

// ---------- état & rendu ----------
const st = { ws: null, step: 1, service: null, day: null, time: null, err: "" };
const money = (v) => { try { return new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency: st.ws.currency || "EUR" }).format(+v || 0); } catch { return v + " " + st.ws.currency; } };
const tz = () => st.ws.timezone || "Europe/Paris";
const days = () => { const out = [], now = new Date(); for (let i = 0; i < 30; i++) { const d = new Date(now.getTime() + i * 864e5); out.push(ymdIn(d, tz())); } return [...new Set(out)]; };
const dow = (ymd) => new Date(ymd + "T12:00:00Z").getUTCDay();
function slotsFor(ymd) {
  const ranges = (st.ws.hours || {})[dow(ymd)] || [], dur = st.service.duration_min, out = [], now = Date.now() + 2 * 3600e3; // délai de prévenance : 2 h
  const busy = (st.ws.busy || []).map((b) => [new Date(b.starts_at).getTime(), new Date(b.starts_at).getTime() + b.duration_min * 60000]);
  for (const [a, b] of ranges) for (let m = toMin(a); m + dur <= toMin(b); m += 30) {
    const start = zonedToUtc(ymd, fromMin(m), tz()).getTime(), end = start + dur * 60000;
    if (start < now) continue; if (busy.some(([s, e]) => start < e && s < end)) continue; out.push(fromMin(m));
  }
  return out;
}
const fmtDay = (ymd, o) => new Date(ymd + "T12:00:00Z").toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { timeZone: "UTC", ...o });
function header() {
  return `<div style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:10px"><button class="icon-btn" data-lang>${lang === "fr" ? "EN" : "FR"}</button></div>
  <div class="bhead"><div class="small" style="opacity:.85;font-weight:700;letter-spacing:.06em">FLOWA</div><h1>${esc(st.ws.name)}</h1>${st.ws.booking_note ? `<p>${esc(st.ws.booking_note)}</p>` : ""}</div>
  <div class="steps">${[1, 2, 3].map((i) => `<i class="${st.step >= i ? "on" : ""}"></i>`).join("")}</div>`;
}
function render() {
  document.documentElement.lang = lang;
  if (!st.ws) { $.innerHTML = `<div class="card" style="margin-top:40px"><h2>${esc(t("not_found"))}</h2></div>${powered()}`; return; }
  let body = "";
  if (st.step === 1) {
    const groups = {}; st.ws.services.forEach((s) => (groups[s.category || ""] = groups[s.category || ""] || []).push(s));
    body = `<h2 style="margin-bottom:12px">${t("choose_service")}</h2>` + Object.entries(groups).map(([g, list]) => `${g ? `<div class="eyebrow" style="margin:14px 0 8px">${esc(g)}</div>` : ""}<div class="list">${list.map((s) =>
      `<button class="row svc" data-svc="${esc(s.id)}"><div class="main"><div class="t">${esc(s.name)}</div><div class="s">${s.duration_min} ${t("min")}${+s.deposit ? ` · ${t("deposit")} ${money(s.deposit)}` : ""}</div></div><div class="r"><b>${money(s.price)}</b></div></button>`).join("")}</div>`).join("");
  } else if (st.step === 2) {
    const D = days(); if (!st.day) st.day = D.find((d) => slotsFor(d).length) || D[0];
    const slots = slotsFor(st.day);
    body = `<button class="pill" data-back>← ${t("back")}</button><h2 style="margin:14px 0 4px">${t("choose_slot")}</h2><p class="muted small" style="margin:0 0 12px">${esc(st.service.name)} · ${st.service.duration_min} ${t("min")} · ${t("tz")} (${esc(tz())})</p>
      <div class="days">${D.map((d) => `<button class="day ${d === st.day ? "on" : ""}" data-day="${d}" ${slotsFor(d).length ? "" : "disabled"}><small>${esc(fmtDay(d, { weekday: "short" }))}</small>${esc(fmtDay(d, { day: "numeric" }))}<small>${esc(fmtDay(d, { month: "short" }))}</small></button>`).join("")}</div>
      ${slots.length ? `<div class="slots">${slots.map((h) => `<button class="slot ${h === st.time ? "on" : ""}" data-time="${h}">${h}</button>`).join("")}</div>` : `<div class="empty" style="margin-top:14px">${t("no_slot")}</div>`}`;
  } else if (st.step === 3) {
    body = `<button class="pill" data-back>← ${t("back")}</button><h2 style="margin:14px 0 4px">${t("your_details")}</h2>
      <p class="muted small" style="margin:0 0 14px">${esc(st.service.name)} · ${esc(fmtDay(st.day, { weekday: "long", day: "numeric", month: "long" }))} · ${st.time}</p>
      <form id="bf" novalidate><div class="two"><div class="field"><label for="b1">${t("first_name")} *</label><input id="b1" name="first_name" autocomplete="given-name" required></div><div class="field"><label for="b2">${t("last_name")}</label><input id="b2" name="last_name" autocomplete="family-name"></div></div>
      <div class="field"><label for="b3">${t("phone")} *</label><input id="b3" name="phone" type="tel" autocomplete="tel" required></div>
      <div class="field"><label for="b4">${t("email")}</label><input id="b4" name="email" type="email" autocomplete="email"></div>
      <div class="field"><label for="b5">${t("note")}</label><textarea id="b5" name="note"></textarea></div>
      <div class="field"><label class="check"><input type="checkbox" name="consent"> <span style="font-size:14px">${t("consent")}</span></label></div>
      ${+st.service.deposit ? `<p class="notice">${esc(T[lang].deposit_info(money(st.service.deposit)))}</p>` : ""}
      ${st.err ? `<p class="small" style="color:var(--bad)">${esc(st.err)}</p>` : ""}
      <button class="btn grad" style="width:100%;margin-top:6px" type="submit">${t("confirm")}</button></form>`;
  } else {
    body = `<div class="card" style="text-align:center;padding:28px 18px"><h2>${t("done_t")}</h2><p class="muted">${esc(T[lang].done_p(fmtDay(st.day, { weekday: "long", day: "numeric", month: "long" }) + " · " + st.time, st.service.name))}</p>
      ${+st.service.deposit ? `<p class="notice" style="text-align:left">${esc(T[lang].deposit_info(money(st.service.deposit)))}</p>` : ""}<button class="btn ghost" data-restart style="margin-top:10px">${t("another")}</button></div>`;
  }
  $.innerHTML = header() + body + powered();
}
const powered = () => `<p class="powered">${t("powered")} <a href="/">FLOWA</a></p>`;

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-svc],[data-day],[data-time],[data-back],[data-lang],[data-restart]"); if (!el) return;
  const d = el.dataset;
  if (d.svc) { st.service = st.ws.services.find((s) => s.id === d.svc); st.step = 2; st.day = null; st.time = null; }
  else if (d.day) { st.day = d.day; st.time = null; }
  else if (d.time) { st.time = d.time; st.step = 3; st.err = ""; }
  else if (d.back !== undefined) st.step = Math.max(1, st.step - 1);
  else if (d.restart !== undefined) { st.step = 1; st.service = null; return init(); }
  else if (d.lang !== undefined) { lang = lang === "fr" ? "en" : "fr"; try { localStorage.setItem("flowa:lang", JSON.stringify(lang)); } catch {} }
  render(); window.scrollTo(0, 0);
});
document.addEventListener("input", (e) => { if (st.err && e.target.closest("#bf")) { st.err = ""; const m = document.querySelector("#bf p.small"); if (m) m.remove(); } });
document.addEventListener("change", (e) => { if (st.err && e.target.closest("#bf")) { st.err = ""; const m = document.querySelector("#bf p.small"); if (m) m.remove(); } });
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "bf") return; e.preventDefault();
  const f = e.target, v = (n) => f.elements[n].value.trim();
  if (!v("first_name") || !v("phone") || !f.elements.consent.checked) { st.err = t("required"); return render(); }
  const btn = f.querySelector("[type=submit]"); btn.disabled = true;
  try {
    await api.book({ service_id: st.service.id, starts_at: zonedToUtc(st.day, st.time, tz()).toISOString(), first_name: v("first_name"), last_name: v("last_name") || null, phone: v("phone"), email: v("email") || null, note: v("note") || null });
    st.step = 4; st.err = "";
  } catch (er) {
    const m = String(er && er.message || er);
    st.err = /slot_taken|taken|overlap/i.test(m) ? t("taken") : `${t("error")} : ${m}`;
    if (/slot_taken|taken|overlap/i.test(m)) { st.ws = (await api.load()) || st.ws; st.step = 2; st.time = null; }
  }
  render();
});
async function init() { try { api = api || await makeApi(); st.ws = await api.load(); } catch (e) { st.ws = null; } render(); }
window.__book = { st, zonedToUtc, slotsFor };
init();
})();
