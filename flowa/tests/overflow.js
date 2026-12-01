// Vérifie l'absence de défilement horizontal sur tous les écrans, petit téléphone, FR et EN.
const { chromium, devices } = require('playwright');
let pass = 0, fail = 0;
(async () => {
  const b = await chromium.launch();
  for (const lng of ['fr', 'en']) {
    const c = await b.newContext({ ...devices['iPhone SE'] }); const p = await c.newPage(); await p.route(/fonts/, r => r.abort());
    await p.goto('http://localhost:8766/app'); await p.waitForSelector('#main');
    for (const v of ['dashboard', 'appointments', 'clients', 'services', 'deposits', 'copilot', 'plans', 'settings']) {
      await p.evaluate(([v, l]) => { localStorage.setItem('flowa:view', JSON.stringify(v)); localStorage.setItem('flowa:lang', JSON.stringify(l)); }, [v, lng]);
      await p.reload(); await p.waitForSelector('#main'); await p.waitForTimeout(300);
      const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      const good = w[0] <= 320 && w[1] === 320; good ? pass++ : fail++; console.log(good ? 'ok  ' : 'FAIL', lng, v, w.join('/'));
    }
    for (const u of ['/', '/r/demo', '/legal']) { await p.goto('http://localhost:8766' + u); await p.waitForTimeout(400); const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); const good = w[0] <= 320 && w[1] === 320; good ? pass++ : fail++; console.log(good ? 'ok  ' : 'FAIL', lng, u, w.join('/')); }
    await c.close();
  }
  console.log(`\n${pass} passed, ${fail} failed`); await b.close();
})();
