// Parcours de réservation en ligne (mode démo, même appareil) + réglages + page légale.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8766';
const OUT = __dirname + '/shots';
let pass = 0, fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); process.exitCode = 1; } else { pass++; console.log('ok  ', m); } };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', colorScheme: 'light' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto(BASE + '/app'); await page.waitForSelector('.kpis'); // crée la démo
  // réglages réservation
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="settings"]');
  ok((await page.textContent('#main')).includes('Réservation en ligne') && (await page.textContent('#booklink')).endsWith('/r/demo'), 'réglages : lien de réservation affiché');
  await page.uncheck('[data-hour-open="6"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => window.__flowa.state.ws.hours[6].length === 0), 'horaires : samedi fermé');
  await page.fill('[data-hour-from="1"]', '10:00'); await page.dispatchEvent('[data-hour-from="1"]', 'change'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => window.__flowa.state.ws.hours[1][0][0] === '10:00'), 'horaires : lundi ouvre à 10:00');
  await page.fill('[data-ws-note]', 'Merci d\'arriver 5 minutes en avance.'); await page.dispatchEvent('[data-ws-note]', 'change'); await page.waitForTimeout(150);
  await page.waitForTimeout(400); await page.screenshot({ path: OUT + '/app-settings-booking.png', fullPage: true });

  // page publique
  await page.goto(BASE + '/r/demo'); await page.waitForSelector('.bhead');
  ok((await page.textContent('.bhead')).includes('MYU Beauty Studio') && (await page.textContent('.bhead')).includes('5 minutes'), 'page publique : nom + message');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page publique sans défilement horizontal (mobile)');
  await page.screenshot({ path: OUT + '/book-1-services.png', fullPage: true });
  await page.click('[data-svc]:has-text("Candy Lips")');
  await page.waitForSelector('.days');
  const satDisabled = await page.evaluate(() => [...document.querySelectorAll('.day')].filter(b => new Date(b.dataset.day + 'T12:00:00Z').getUTCDay() === 6).every(b => b.disabled));
  ok(satDisabled, 'samedis désactivés (fermé)');
  const slots = await page.$$eval('.slot', s => s.map(x => x.textContent));
  ok(slots.length > 0 && slots.every(h => h >= '09:00' && h <= '15:30'), 'créneaux dans les horaires (fin avant 18:00 pour 150 min) : ' + slots.slice(0, 4).join(','));
  await page.screenshot({ path: OUT + '/book-2-slots.png', fullPage: true });
  const chosenDay = await page.$eval('.day.on', b => b.dataset.day);
  const chosen = slots[0]; await page.click(`.slot:has-text("${chosen}")`);
  await page.click('#bf [type=submit]');
  ok((await page.textContent('#bf')).includes('obligatoires'), 'validation des champs');
  await page.fill('[name=first_name]', 'Chloé'); await page.fill('[name=last_name]', 'R.'); await page.fill('[name=phone]', '+596 696 99 99 99'); await page.fill('[name=email]', 'chloe@example.com');
  await page.check('[name=consent]');
  ok((await page.textContent('#bf')).includes('acompte de 50,00'), 'acompte annoncé (sans paiement)');
  await page.screenshot({ path: OUT + '/book-3-details.png', fullPage: true });
  await page.click('#bf [type=submit]'); await page.waitForSelector('text=Demande envoyée');
  ok(true, 'demande envoyée');
  await page.screenshot({ path: OUT + '/book-4-done.png', fullPage: true });
  // créneau désormais occupé
  await page.click('[data-restart]'); await page.waitForSelector('[data-svc]');
  await page.click('[data-svc]:has-text("Candy Lips")'); const dayBtn = page.locator(`.day[data-day="${chosenDay}"]`);
  let slots2 = [];
  if (await dayBtn.isEnabled()) { await dayBtn.click(); slots2 = await page.$$eval('.slot', s => s.map(x => x.textContent)); }
  ok(!slots2.includes(chosen), 'le créneau réservé n\'est plus proposé' + (slots2.length ? '' : ' (journée désormais complète)'));
  await page.click('[data-lang]');
  ok((await page.textContent('body')).includes('Choose a time'), 'page publique en anglais');


  // côté établissement
  await page.goto(BASE + '/app'); await page.waitForSelector('#main'); await page.click('nav.bottom [data-nav="dashboard"]'); await page.waitForSelector('.kpis');
  ok((await page.textContent('.card.hero')).includes('booking request') || (await page.textContent('.card.hero')).includes('demande(s) de réservation'), 'briefing : nouvelle demande en ligne');
  await page.click('nav.bottom [data-nav="clients"]');
  ok((await page.textContent('#main')).includes('Chloé'), 'cliente créée automatiquement');
  await page.click('nav.bottom [data-nav="appointments"]'); await page.click('[data-appttab="upcoming"]');
  const row = page.locator('#main .row', { hasText: 'Chloé' });
  ok((await row.textContent()).match(/Online|En ligne/) && (await row.textContent()).match(/Pending|En attente/), 'RDV en attente avec badge « En ligne »');
  await row.click(); await page.selectOption('[name=status]', 'confirmed'); await page.click('button[type=submit]'); await page.waitForSelector('#modal', { state: 'detached' });
  ok(await page.evaluate(() => window.__flowa.state.db.appointments.some(a => a.extra.source === 'online' && a.status === 'confirmed')), 'le pro confirme la demande');

  // réservation désactivée -> page indisponible
  await page.click('nav.bottom [data-action="more"]'); await page.click('.menu [data-nav="settings"]');
  await page.uncheck('[data-ws-check="booking_enabled"]'); await page.waitForTimeout(150);
  await page.goto(BASE + '/r/demo'); await page.waitForTimeout(500);
  ok((await page.textContent('#book')).match(/n'existe pas|doesn't exist/), 'réservation désactivée : page indisponible');
  await page.goto(BASE + '/r/inconnu'); await page.waitForTimeout(500);
  ok((await page.textContent('#book')).match(/n'existe pas|doesn't exist/), 'adresse inconnue : page indisponible');

  // page légale + lien landing
  await page.goto(BASE + '/legal');
  ok((await page.textContent('body')).includes('Politique de confidentialité') && (await page.textContent('body')).includes('19 €'), 'page légale (mentions, CGV, confidentialité)');
  await page.goto(BASE + '/'); ok(await page.isVisible('footer a[href="/legal"]'), 'lien légal dans le pied de page');
  ok(errors.length === 0, 'aucune erreur JS ' + errors.join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
