// Chemin "Supabase" de FLOWA contre une API Supabase simulée (auth + PostgREST + RPC), RLS par établissement.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8766';
let pass = 0, fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); process.exitCode = 1; } else { pass++; console.log('ok  ', m); } };
const SB = 'https://xyvhlbrdqezepmxyqbui.supabase.co';
const db = { flowa_workspaces: [], flowa_members: [], flowa_clients: [], flowa_services: [], flowa_appointments: [], flowa_deposits: [], flowa_subscriptions: [] };
const user = { id: 'u1', email: 'pro@example.com', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
const session = () => ({ access_token: 'tok', refresh_token: 'ref', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user });
// un autre établissement (autre utilisateur) : ne doit jamais être visible
db.flowa_workspaces.push({ id: 'other-ws', name: 'Autre', created_at: '2020-01-01' }); db.flowa_members.push({ workspace_id: 'other-ws', user_id: 'u2' });
db.flowa_clients.push({ id: 'secret', workspace_id: 'other-ws', first_name: 'Secret', created_at: '2020-01-01' });
let n = 0; const isMember = (ws) => db.flowa_members.some((m) => m.workspace_id === ws && m.user_id === user.id);
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['Pixel 7'], locale: 'fr-FR' })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.route('**/api/config', r => r.fulfill({ json: { supabaseUrl: SB, supabaseAnonKey: 'anon-test' } }));
  await page.route(SB + '/**', async (route) => {
    const req = route.request(), u = new URL(req.url()), m = req.method();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const J = (body, status = 200) => route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (u.pathname === '/auth/v1/token') return req.postDataJSON().password === 'secret123' ? J(session()) : J({ error: 'invalid_grant', error_description: 'Invalid login credentials' }, 400);
    if (u.pathname === '/auth/v1/signup') return J({ ...user, identities: [{}] });
    if (u.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, headers: cors });
    if (u.pathname === '/auth/v1/user') return J(user);
    if (req.headers()['authorization'] !== 'Bearer tok') return J({ message: 'unauthenticated' }, 401);
    if (u.pathname === '/rest/v1/rpc/flowa_create_workspace') {
      const b = req.postDataJSON(); const w = { id: 'ws' + (++n), owner_id: user.id, name: b.p_name, sector: b.p_sector, currency: b.p_currency, language: b.p_language, modules: b.p_modules, created_at: new Date().toISOString() };
      db.flowa_workspaces.push(w); db.flowa_members.push({ workspace_id: w.id, user_id: user.id, role: 'owner' });
      db.flowa_subscriptions.push({ id: 'sub' + n, workspace_id: w.id, plan: 'pro', status: 'trial', trial_ends: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), addons: [], created_at: w.created_at });
      return J(w);
    }
    const tb = u.pathname.replace('/rest/v1/', ''); if (!db[tb]) return J({ message: 'no table' }, 404);
    const wsOf = (r) => tb === 'flowa_workspaces' ? r.id : r.workspace_id;
    const visible = db[tb].filter((r) => isMember(wsOf(r))); // RLS simulée
    const f = (rows) => { let out = rows; for (const [k, v] of u.searchParams) { if (v.startsWith('eq.')) out = out.filter((r) => String(r[k]) === v.slice(3)); } return out; };
    const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
    const send = (rows) => J(single ? rows[0] : rows);
    if (m === 'GET') { let rows = f(visible).sort((a, b) => a.created_at.localeCompare(b.created_at)); if (u.searchParams.get('limit')) rows = rows.slice(0, +u.searchParams.get('limit')); return send(rows); }
    if (m === 'POST') { const rows = [].concat(req.postDataJSON()).map((r) => ({ ...r, id: 'id' + (++n), created_at: new Date(Date.now() + n).toISOString() })); if (rows.some((r) => !isMember(r.workspace_id))) return J({ message: 'RLS violation' }, 403); db[tb].push(...rows); return send(rows); }
    if (m === 'PATCH') { const rows = f(visible); const b = req.postDataJSON();
      if (tb === 'flowa_subscriptions' && (b.status === 'active' || ('trial_ends' in b))) return J({ message: 'Statut réservé au système de paiement' }, 400);
      rows.forEach((r) => Object.assign(r, b)); return send(rows); }
    if (m === 'DELETE') { const ids = new Set(f(visible).map((r) => r.id)); db[tb] = db[tb].filter((r) => !ids.has(r.id)); return route.fulfill({ status: 204, headers: cors }); }
  });

  await page.goto(BASE + '/app'); await page.waitForSelector('#authform');
  ok(true, 'login screen in live mode');
  await page.click('[data-authmode="signup"]'); await page.fill('[name=email]', 'pro@example.com'); await page.fill('[name=password]', 'secret123');
  await page.click('#authform button[type=submit]'); await page.waitForSelector('text=Compte créé'); ok(true, 'signup → confirm email');
  await page.fill('[name=email]', 'pro@example.com'); await page.fill('[name=password]', 'bad-pass'); await page.click('#authform button[type=submit]');
  await page.waitForSelector('text=Invalid login credentials'); ok(true, 'wrong password rejected');
  await page.fill('[name=email]', 'pro@example.com'); await page.fill('[name=password]', 'secret123'); await page.click('#authform button[type=submit]');
  await page.waitForSelector('#setupform'); ok(true, 'first login → business setup');
  await page.fill('[name=name]', 'Studio Test'); await page.selectOption('[name=sector]', 'pmu'); await page.selectOption('[name=currency]', 'EUR');
  await page.click('#setupform button[type=submit]'); await page.waitForSelector('.kpis');
  ok(db.flowa_workspaces.some((w) => w.name === 'Studio Test' && w.modules.includes('pmu')), 'workspace created via RPC with PMU module');
  ok((await page.textContent('.chip')).includes('Live'), 'live badge');
  ok(!(await page.textContent('body')).includes('Secret'), 'other workspace data not visible (RLS)');
  ok((await page.textContent('#main')).includes('Essai gratuit'), '14-day trial created');
  const ws = db.flowa_workspaces.find((w) => w.name === 'Studio Test').id;

  await page.click('#main [data-new="clients"]'); await page.fill('[name=first_name]', 'Lea'); await page.fill('[name=x_skin_type]', 'Sèche');
  await page.click('button[type=submit]'); await page.waitForSelector('#modal', { state: 'detached' });
  const lea = db.flowa_clients.find((c) => c.first_name === 'Lea');
  ok(lea && lea.workspace_id === ws && lea.extra.skin_type === 'Sèche', 'client inserted with workspace_id + PMU extra');
  await page.click('#main [data-new="services"]'); await page.fill('[name=name]', 'Lips'); await page.fill('[name=price]', '200'); await page.fill('[name=deposit]', '40');
  await page.click('button[type=submit]'); await page.waitForSelector('#modal', { state: 'detached' });
  ok(db.flowa_services[0]?.price === 200, 'service inserted');
  await page.click('.card.hero [data-new="appointments"]');
  await page.selectOption('[name=client_id]', lea.id); await page.selectOption('[name=service_id]', db.flowa_services[0].id); await page.selectOption('[name=x_technique]', 'lips');
  await page.click('button[type=submit]'); await page.waitForSelector('#modal', { state: 'detached' });
  const ap = db.flowa_appointments[0];
  ok(ap && ap.deposit_required === 40 && ap.extra.technique === 'lips' && !('_date' in ap) && ap.workspace_id === ws, 'appointment inserted (clean columns)');
  await page.click('#main .row:has-text("Lea")'); await page.click('[data-depositfor]'); await page.click('button[type=submit]'); await page.waitForSelector('#modal', { state: 'detached' });
  ok(db.flowa_deposits[0]?.amount === 40, 'deposit inserted');
  await page.click('nav.bottom [data-nav="appointments"]'); await page.click('[data-appttab="upcoming"]');
  await page.click('#main .row'); await page.selectOption('[name=status]', 'confirmed'); await page.click('button[type=submit]'); await page.waitForSelector('#modal', { state: 'detached' });
  ok(db.flowa_appointments[0].status === 'confirmed', 'appointment updated');
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="plans"]');
  await page.click('[data-plan="studio"]'); await page.waitForTimeout(300);
  ok(db.flowa_subscriptions.find((s) => s.workspace_id === ws).plan === 'studio', 'plan choice during trial saved');
  await page.click('[data-module="copilot"]'); await page.waitForTimeout(300);
  ok(!db.flowa_workspaces.find((w) => w.id === ws).modules.includes('copilot'), 'module toggle saved');
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="settings"]');
  await page.selectOption('[data-ws="currency"]', 'GBP'); await page.waitForTimeout(300);
  ok(db.flowa_workspaces.find((w) => w.id === ws).currency === 'GBP', 'currency saved to workspace');
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="deposits"]'); await page.click('#main .row'); await page.click('[data-delete]');
  await page.waitForSelector('#modal', { state: 'detached' });
  ok(db.flowa_deposits.length === 0, 'deposit deleted');
  await page.reload(); await page.waitForSelector('.kpis'); ok(true, 'session restored after reload');
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="settings"]'); await page.click('[data-action="logout"]');
  await page.waitForSelector('#authform'); ok(true, 'logout');
  ok(errors.length === 0, 'no JS errors ' + errors.join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
