const { chromium } = require('playwright');
const out = process.argv[2], jobs = process.argv.slice(3);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const j of jobs) {
    const [p, w, h, bg, alpha] = j.split(':');
    const page = await (await b.newContext({ viewport: { width: +w, height: +h } })).newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    const t0 = Date.now();
    await page.goto(`http://localhost:8765/${process.env.PAGE || 'index.html'}?p=${p}&w=${w}&h=${h}&bg=${encodeURIComponent(bg || '#f4f4f4')}&alpha=${alpha || 0}`);
    try { await page.waitForFunction(() => window.__done === true, null, { timeout: 120000 }); } catch { console.log(p, 'TIMEOUT', errs.join(' | ')); continue; }
    if (alpha === '1') await page.locator('canvas').screenshot({ path: `${out}/${p}.png`, type: 'png', omitBackground: true });
    else await page.locator('canvas').screenshot({ path: `${out}/${p}.jpg`, type: 'jpeg', quality: 90 });
    console.log(p, 'ok', ((Date.now() - t0) / 1000).toFixed(1) + 's', errs.length ? 'ERR ' + errs.join(' | ') : '');
  }
  await b.close();
})();
