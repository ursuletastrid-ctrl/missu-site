const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8766';
const OUT = __dirname + '/shots';
require('fs').mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); process.exitCode = 1; } else { pass++; console.log('ok  ', m); } };
const gone = (p) => p.waitForSelector('#modal', { state: 'detached' });
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (opts) => { const c = await browser.newContext(opts); const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept()); await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); return p; };

  // ---- Landing ----
  const L = await mk({ ...devices['iPhone 13'], locale: 'fr-FR', colorScheme: 'light' });
  await L.goto(BASE + '/');
  ok((await L.textContent('h1')).includes('Let your business flow'), 'landing hero');
  ok((await L.textContent('#pricing')).includes('19 €') && (await L.textContent('#pricing')).includes('49 €') && (await L.textContent('#pricing')).includes('89 €'), 'landing 3 plans 19/49/89');
  ok(await L.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'landing no horizontal scroll (mobile)');
  await L.evaluate(() => document.querySelectorAll('.reveal').forEach(e => e.classList.add('in')));
  await L.screenshot({ path: OUT + '/landing-mobile-light.png', fullPage: true });
  await L.click('#lang');
  ok((await L.textContent('.lead')).startsWith('Calendar, clients'), 'landing EN');
  await L.click('#theme');
  ok(await L.evaluate(() => document.documentElement.dataset.theme === 'dark'), 'landing dark mode toggle');
  await L.evaluate(() => document.querySelectorAll('.reveal').forEach(e => e.classList.add('in')));
  await L.screenshot({ path: OUT + '/landing-mobile-dark-en.png', fullPage: true });
  await L.click('#lang');
  ok((await L.getAttribute('a.btn.grad.lg', 'href')) === '/app', 'landing CTA → /app');

  // ---- App (démo) mobile ----
  const page = await mk({ ...devices['iPhone 13'], locale: 'fr-FR', colorScheme: 'light' });
  await page.goto(BASE + '/app');
  await page.waitForSelector('.kpis');
  ok((await page.textContent('.ws')).includes('MYU Beauty Studio'), 'pilot workspace MYU Beauty Studio');
  ok((await page.textContent('.card.hero')).includes('rendez-vous aujourd'), 'daily briefing on dashboard');
  ok((await page.textContent('#main')).includes('Retouches à prévoir') && (await page.textContent('#main')).includes('Microblading'), 'PMU touch-ups due');
  ok((await page.textContent('#main')).includes('Essai gratuit'), 'trial banner');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'app no horizontal scroll (mobile)');
  await page.waitForTimeout(500); await page.screenshot({ path: OUT + '/app-dashboard-mobile.png', fullPage: true });

  // clients
  await page.click('nav.bottom [data-nav="clients"]');
  const n0 = (await page.$$('#main .row')).length;
  await page.click('#main [data-new="clients"]');
  ok(await page.isVisible('.module-box'), 'PMU module fields in client form');
  await page.click('button[type=submit]');
  ok((await page.textContent('#formerr')).includes('obligatoire'), 'required validation');
  await page.fill('[name=first_name]', 'Sophie'); await page.fill('[name=last_name]', 'Test'); await page.fill('[name=phone]', '0696 11 22 33');
  await page.fill('[name=x_skin_type]', 'Mixte'); await page.check('[name=x_consent]');
  await page.click('button[type=submit]'); await gone(page);
  ok((await page.$$('#main .row')).length === n0 + 1, 'client created');
  ok(await page.evaluate(() => { const c = window.__flowa.state.db.clients.find(c => c.first_name === 'Sophie'); return c.extra.skin_type === 'Mixte' && c.extra.consent === true; }), 'PMU client extra saved');
  await page.fill('[data-clientsearch]', 'soph');
  ok((await page.$$('#main .row')).length === 1, 'client search');
  await page.fill('[data-clientsearch]', '');

  // services via "Plus"
  await page.click('nav.bottom [data-action="more"]');
  await page.click('.menu [data-nav="services"]');
  const s0 = (await page.$$('#main .row')).length;
  await page.click('#main [data-new="services"]');
  await page.fill('[name=name]', 'Powder Brows'); await page.fill('[name=duration_min]', '120'); await page.fill('[name=price]', '300'); await page.fill('[name=deposit]', '60');
  await page.click('button[type=submit]'); await gone(page);
  ok((await page.$$('#main .row')).length === s0 + 1, 'service created (via More menu)');

  // appointment
  await page.click('nav.bottom [data-nav="appointments"]');
  await page.click('#main [data-new="appointments"]');
  await page.selectOption('[name=client_id]', { label: 'Sophie Test' });
  const svc = await page.$eval('[name=service_id]', s => [...s.options].find(o => o.text.includes('Powder')).value);
  await page.selectOption('[name=service_id]', svc);
  ok(await page.inputValue('[name=price]') === '300' && await page.inputValue('[name=deposit_required]') === '60', 'service autofill');
  await page.fill('[name=_time]', '16:30'); await page.selectOption('[name=status]', 'confirmed'); await page.selectOption('[name=x_technique]', 'powder_brows');
  await page.click('button[type=submit]'); await gone(page);
  ok((await page.textContent('#main')).includes('16:30') && (await page.textContent('#main')).includes('Acompte dû'), 'appointment with deposit due');
  await page.click('#main .row:has-text("Sophie")'); await page.click('[data-depositfor]');
  ok(await page.inputValue('[name=amount]') === '60', 'deposit prefilled');
  await page.click('button[type=submit]'); await gone(page);
  ok((await page.textContent('#main .row:has-text("Sophie")')).includes('Acompte réglé'), 'deposit recorded');
  await page.click('#main .row:has-text("Sophie")'); await page.selectOption('[name=status]', 'done');
  ok((await page.inputValue('[name=x_touchup_on]')) !== '', 'touch-up date auto-set (+6 weeks) when done');
  await page.click('button[type=submit]'); await gone(page);
  await page.click('[data-day="1"]'); await page.click('[data-day="-1"]'); await page.click('[data-appttab="upcoming"]');
  ok((await page.$$('#main .row')).length >= 2, 'calendar tabs/navigation');

  // deposits
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="deposits"]');
  ok((await page.textContent('#main')).includes('110,00'), 'deposits total (50 + 60)');
  await page.click('[data-depfilter="pending"]'); ok((await page.$$('#main .row')).length === 0, 'deposit filter');

  // copilot
  await page.click('nav.bottom [data-nav="copilot"]');
  const cop = await page.textContent('#main');
  ok(cop.includes('Briefing du jour') && cop.includes('jour le moins rempli') && cop.includes('chiffre d\'affaires'), 'copilot insights (slow day, top service)');
  ok(cop.includes('sans visite depuis plus de 90 jours'), 'copilot inactive clients');
  await page.selectOption('[data-camp="goal"]', 'winback'); await page.selectOption('[data-camp="channel"]', 'insta');
  ok((await page.textContent('#camptext')).includes('Vous nous manquez') && (await page.textContent('#camptext')).includes('#'), 'campaign generator (win-back, Instagram)');
  await page.waitForTimeout(500); await page.screenshot({ path: OUT + '/app-copilot-mobile.png', fullPage: true });

  // plans & modules
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="plans"]');
  const pl = await page.textContent('#main');
  ok(pl.includes('19 €') && pl.includes('49 €') && pl.includes('89 €') && pl.includes('Essai gratuit'), 'plans page 3 tiers + trial');
  await page.click('[data-plan="studio"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => window.__flowa.state.db.subscriptions[0].plan === 'studio' && window.__flowa.state.db.subscriptions[0].status === 'trial'), 'choose plan during trial (no payment)');
  await page.click('[data-module="pmu"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => !window.__flowa.state.ws.modules.includes('pmu')), 'disable PMU module');
  await page.click('nav.bottom [data-nav="appointments"]'); await page.click('#main [data-new="appointments"]');
  ok(!(await page.isVisible('.module-box')), 'PMU fields hidden when module disabled');
  await page.click('[data-close]');
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="plans"]'); await page.click('[data-module="pmu"]');
  await page.click('[data-action="cancelsub"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => window.__flowa.effectivePlan() === 'starter'), 'cancel → starter rights');
  await page.click('nav.bottom [data-nav="copilot"]');
  ok((await page.textContent('#main')).includes('formule Pro'), 'advanced copilot locked on starter');
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="plans"]');
  await page.click('[data-plan="pro"]'); // abonnement payant -> message, aucune activation
  ok(await page.evaluate(() => window.__flowa.state.db.subscriptions[0].status === 'canceled'), 'paid subscribe never activates without payment');
  await page.click('[data-action="trial"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => window.__flowa.effectivePlan() === 'studio'), 'restart trial (demo)');

  // settings: currency, sector, theme, lang
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="settings"]');
  await page.selectOption('[data-ws="currency"]', 'USD'); await page.waitForTimeout(150);
  await page.click('nav.bottom [data-nav="dashboard"]');
  ok((await page.textContent('#main')).includes('$'), 'multi-currency (USD)');
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="settings"]');
  await page.selectOption('[data-ws="sector"]', 'coaching'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => window.__flowa.state.ws.sector === 'coaching'), 'sector change');
  await page.fill('[data-ws="name"]', 'MYU Beauty Studio'); await page.waitForTimeout(600);
  await page.click('[data-settheme="dark"]');
  ok(await page.evaluate(() => document.documentElement.dataset.theme === 'dark'), 'dark mode');
  await page.click('[data-setlang="en"]');
  await page.click('nav.bottom [data-nav="dashboard"]');
  ok((await page.textContent('#main')).includes('Upcoming appointments'), 'English UI');
  await page.waitForTimeout(500); await page.screenshot({ path: OUT + '/app-dashboard-dark-en.png', fullPage: true });
  await page.reload(); await page.waitForSelector('.kpis');
  ok((await page.textContent('#main')).includes('Upcoming') && await page.evaluate(() => document.documentElement.dataset.theme === 'dark'), 'lang + theme persisted');
  await page.click('nav.bottom [data-nav="clients"]');
  ok((await page.textContent('#main')).includes('Sophie'), 'data persisted');
  await page.click('#main .row:has-text("Sophie")'); await page.click('[data-delete]'); await gone(page);
  ok(!(await page.textContent('#main')).includes('Sophie'), 'client deleted');
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="settings"]');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="export"]')]);
  ok(dl.suggestedFilename().startsWith('flowa-export'), 'JSON export');

  // ---- desktop ----
  const D = await mk({ viewport: { width: 1366, height: 900 }, locale: 'fr-FR', colorScheme: 'dark' });
  await D.goto(BASE + '/app'); await D.waitForSelector('.kpis');
  ok(await D.isVisible('.side'), 'desktop sidebar');
  await D.waitForTimeout(800); await D.screenshot({ path: OUT + '/app-dashboard-desktop-dark.png' });
  await D.click('.side [data-nav="copilot"]'); await D.waitForTimeout(800); await D.screenshot({ path: OUT + '/app-copilot-desktop.png', fullPage: true });
  await D.click('.side [data-nav="plans"]'); await D.waitForTimeout(800); await D.screenshot({ path: OUT + '/app-plans-desktop.png', fullPage: true });
  await D.goto(BASE + '/'); await D.evaluate(() => document.querySelectorAll('.reveal').forEach(e => e.classList.add('in')));
  await D.waitForTimeout(800); await D.screenshot({ path: OUT + '/landing-desktop-dark.png' });

  ok(errors.length === 0, 'no JS errors ' + errors.join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
