// Exécute supabase-schema.sql dans PostgreSQL (PGlite) avec un module "auth" simulé comme Supabase,
// puis vérifie RLS, création d'établissement, réservation publique et garde-fous d'abonnement.
import { PGlite } from "@electric-sql/pglite";
import fs from "fs";
const schema = fs.readFileSync(process.argv[2], "utf8");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("ok  ", m); } else { fail++; console.log("FAIL", m); process.exitCode = 1; } };
const db = new PGlite();
const q = (s, p) => db.query(s, p);
const expectErr = async (fn, re, m) => { try { await fn(); ok(false, m + " (aucune erreur)"); } catch (e) { ok(re.test(e.message), m + " → " + e.message.slice(0, 70)); } };

await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on all functions in schema auth to anon, authenticated, service_role;
`);
await db.exec(`grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);
await db.exec(schema);
ok(true, "schéma exécuté sans erreur");
await db.exec(schema);
ok(true, "schéma ré-exécutable (idempotent)");
// droits par défaut de Supabase


const U1 = "11111111-1111-1111-1111-111111111111", U2 = "22222222-2222-2222-2222-222222222222";
await q(`insert into auth.users values ($1,'a@x.io'),($2,'b@x.io')`, [U1, U2]);
const as = async (uid, role, fn) => {
  await db.exec(`set request.jwt.claim.sub = '${uid || ""}'; set request.jwt.claim.role = '${role}'; set role ${role};`);
  try { return await fn(); } finally { await db.exec(`reset role; reset request.jwt.claim.sub; reset request.jwt.claim.role;`); }
};

// création d'établissements
const w1 = (await as(U1, "authenticated", () => q(`select * from flowa_create_workspace('Studio Un','pmu','EUR','fr',array['pmu','copilot','booking'],'America/Martinique','studio-un')`))).rows[0];
const w2 = (await as(U2, "authenticated", () => q(`select * from flowa_create_workspace('Autre','beauty','EUR','fr',array['copilot'],'Europe/Paris','autre')`))).rows[0];
ok(w1 && w1.slug === "studio-un" && w1.timezone === "America/Martinique", "flowa_create_workspace crée l'établissement");
const sub1 = (await q(`select * from flowa_subscriptions where workspace_id=$1`, [w1.id])).rows[0];
ok(sub1.status === "trial" && sub1.plan === "pro" && sub1.trial_ends, "essai de 14 jours créé automatiquement");
await expectErr(() => as(null, "anon", () => q(`select * from flowa_create_workspace('X','pmu','EUR','fr',null,null,null)`)), /not authenticated/, "création refusée sans compte");
await expectErr(() => as(U2, "authenticated", () => q(`select * from flowa_create_workspace('Doublon','pmu','EUR','fr',null,null,'STUDIO-UN')`)), /duplicate|unique/, "adresse de réservation unique (insensible à la casse)");

// RLS : isolement des établissements
const svc = (await as(U1, "authenticated", () => q(`insert into flowa_services(workspace_id,name,duration_min,price,deposit) values ($1,'Lèvres',120,280,50) returning *`, [w1.id]))).rows[0];
await as(U1, "authenticated", () => q(`insert into flowa_clients(workspace_id,first_name,phone) values ($1,'Lea','0600')`, [w1.id]));
const seen = await as(U2, "authenticated", () => q(`select count(*)::int n from flowa_clients`));
ok(seen.rows[0].n === 0, "RLS : un autre établissement ne voit pas les clients");
await expectErr(() => as(U2, "authenticated", () => q(`insert into flowa_clients(workspace_id,first_name) values ($1,'Intrus')`, [w1.id])), /row-level security/, "RLS : écriture interdite dans un autre établissement");
const anonSee = await as(null, "anon", async () => { try { return (await q(`select count(*)::int n from flowa_clients`)).rows[0].n; } catch { return "denied"; } });
ok(anonSee === "denied" || anonSee === 0, "visiteur anonyme : aucun accès direct aux tables");
const upd = await as(U2, "authenticated", () => q(`update flowa_workspaces set name='piraté' where id=$1`, [w1.id]));
ok((await q(`select name from flowa_workspaces where id=$1`, [w1.id])).rows[0].name === "Studio Un", "RLS : impossible de modifier l'établissement d'un autre");

// garde-fous abonnement
await expectErr(() => as(U1, "authenticated", () => q(`update flowa_subscriptions set status='active' where workspace_id=$1`, [w1.id])), /réservé au système de paiement|permission denied/, "auto-activation d'un abonnement payant bloquée");
await expectErr(() => as(U1, "authenticated", () => q(`update flowa_subscriptions set trial_ends=current_date+365 where workspace_id=$1`, [w1.id])), /réservé|permission denied/, "prolongation de l'essai bloquée");
await as(U1, "authenticated", () => q(`update flowa_subscriptions set plan='studio' where workspace_id=$1`, [w1.id]));
ok((await q(`select plan from flowa_subscriptions where workspace_id=$1`, [w1.id])).rows[0].plan === "studio", "changement de formule autorisé pendant l'essai");
await db.exec(`set request.jwt.claim.role='service_role'; set role service_role;`);
await q(`update flowa_subscriptions set status='active', provider='stripe' where workspace_id=$1`, [w1.id]);
await db.exec(`reset role; reset request.jwt.claim.role;`);
ok((await q(`select status from flowa_subscriptions where workspace_id=$1`, [w1.id])).rows[0].status === "active", "le serveur (webhook, service_role) peut activer l'abonnement");

await expectErr(() => as(U1, "authenticated", () => q(`insert into flowa_subscriptions(workspace_id,plan,status) values ($1,'studio','active')`, [w2.id])), /permission denied|row-level|réservé/, "création d'abonnement depuis le navigateur interdite");
await expectErr(() => as(U1, "authenticated", () => q(`delete from flowa_subscriptions where workspace_id=$1`, [w1.id]).then((r) => { if (!r.affectedRows) throw new Error("permission denied (0 ligne)"); })), /permission denied/, "suppression d'abonnement depuis le navigateur interdite");
await as(U1, "authenticated", () => q(`update flowa_subscriptions set status='canceled' where workspace_id=$1`, [w1.id])).catch(() => {});
// réservation publique
ok((await as(null, "anon", () => q(`select flowa_public_workspace('studio-un') j`))).rows[0].j === null, "page publique inactive tant que la réservation n'est pas activée");
await as(U1, "authenticated", () => q(`update flowa_workspaces set booking_enabled=true where id=$1`, [w1.id]));
const pub = (await as(null, "anon", () => q(`select flowa_public_workspace('STUDIO-UN') j`))).rows[0].j;
ok(pub && pub.name === "Studio Un" && pub.services.length === 1 && pub.timezone === "America/Martinique", "page publique : établissement + prestations");
ok(!JSON.stringify(pub).includes("Lea"), "page publique : aucune donnée client exposée");
ok((await as(null, "anon", () => q(`select flowa_public_workspace('autre') j`))).rows[0].j === null, "page publique masquée si le module n'est pas actif");
// prochain mardi 10:00 heure de Martinique (UTC-4) = 14:00 UTC
const tue = (await q(`select ((date_trunc('week', now() at time zone 'America/Martinique') + interval '8 days' + time '10:00') at time zone 'America/Martinique') t`)).rows[0].t;
const book = (s, name = "Zoé", phone = "0696") => as(null, "anon", () => q(`select flowa_public_book('studio-un',$1,$2,$3,null,$4,null,null) j`, [svc.id, s, name, phone]));
const r1 = (await book(tue)).rows[0].j;
ok(r1 && r1.ok, "réservation publique acceptée sur un créneau libre");
const ap = (await q(`select a.*, c.first_name from flowa_appointments a join flowa_clients c on c.id=a.client_id where a.id=$1`, [r1.appointment_id])).rows[0];
ok(ap.status === "pending" && ap.extra.source === "online" && Number(ap.deposit_required) === 50 && ap.first_name === "Zoé", "RDV en attente, acompte repris de la prestation, client créé");
await expectErr(() => book(new Date(new Date(tue).getTime() + 3600e3)), /slot_taken/, "chevauchement refusé");
const sun = (await q(`select ((date_trunc('week', now() at time zone 'America/Martinique') + interval '13 days' + time '10:00') at time zone 'America/Martinique') t`)).rows[0].t;
await expectErr(() => book(sun), /closed/, "dimanche fermé refusé");
const late = (await q(`select ((date_trunc('week', now() at time zone 'America/Martinique') + interval '9 days' + time '17:00') at time zone 'America/Martinique') t`)).rows[0].t;
await expectErr(() => book(late), /closed/, "dépassement de l'heure de fermeture refusé (17:00 + 2 h > 18:00)");
await expectErr(() => book(new Date(Date.now() + 3600e3)), /out_of_range/, "délai de prévenance de 2 h respecté");
await expectErr(() => as(null, "anon", () => q(`select flowa_public_book('studio-un',$1,$2,'',null,'',null,null)`, [svc.id, tue])), /missing_fields/, "champs obligatoires vérifiés");
const wed = (h) => q(`select ((date_trunc('week', now() at time zone 'America/Martinique') + interval '9 days' + time '${h}') at time zone 'America/Martinique') t`).then((r) => r.rows[0].t);
await book(await wed("09:00"), "Zoé", "0696"); await book(await wed("11:00"), "Zoé", "0696");
await expectErr(async () => book(await wed("13:00"), "Zoé", "0696"), /too_many_requests/, "anti-abus : 3 demandes en attente max par téléphone");
const nClients = (await q(`select count(*)::int n from flowa_clients where workspace_id=$1 and phone='0696'`, [w1.id])).rows[0].n;
ok(nClients === 1, "le même client n'est pas dupliqué");
console.log(`\n${pass} passed, ${fail} failed`);
