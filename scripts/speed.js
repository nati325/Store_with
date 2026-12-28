/**
 * מדידת מהירות במעבדה: טלפון 390×844 (DPR 3), מטמון קר, RTT 150ms, ‏1.6Mbps, מעבד מואט פי 4, חציון של 3.
 * הרצה מול build ייצור:  NODE_PATH=$(npm root -g) node scripts/speed.js [http://localhost:3000]
 */
const { chromium } = require("playwright");
const B = process.argv[2] || "http://localhost:3000";
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

async function open(browser, cart) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  if (cart) await ctx.addInitScript((c) => localStorage.setItem("shoresh-cart", c), cart);
  await ctx.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, events: [] };
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__m.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__m.cls += e.value; })).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.interactionId) window.__m.events.push(e.duration); })).observe({ type: "event", durationThreshold: 16, buffered: true });
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  return { ctx, page };
}

(async () => {
  const browser = await chromium.launch();
  // שני פריטים בסל
  const s = await browser.newContext(); const p = await s.newPage();
  const lines = [];
  for (const slug of ["lava-bracelet", "braided-leather"]) {
    await p.goto(`${B}/products/${slug}`, { waitUntil: "networkidle" });
    const size = p.locator(".size-opt input:not(:disabled)").first();
    if (await size.count()) await size.check({ force: true });
    await p.locator(".buy > button.btn").first().click(); await p.waitForSelector("dialog.added");
    await p.keyboard.press("Escape");
  }
  const cart = await p.evaluate(() => localStorage.getItem("shoresh-cart"));
  await s.close();

  let failed = false;
  const report = (name, value, limit, unit = "ms") => { const ok = value <= limit; failed ||= !ok; console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${unit ? Math.round(value) + unit : value.toFixed(3)} (עד ${limit}${unit})`); };

  for (const [name, path] of [["בית", "/"], ["חנות", "/shop"], ["מוצר", "/products/lava-bracelet"], ["סל", "/cart"]]) {
    const lcp = [], cls = [];
    for (let i = 0; i < 3; i++) {
      const { ctx, page } = await open(browser, name === "סל" ? cart : null);
      await page.goto(B + path, { waitUntil: "networkidle", timeout: 60000 });
      const first = await page.evaluate(() => window.__m.lcp);
      for (let y = 0; y < 8000; y += 700) { await page.mouse.wheel(0, 700); await page.waitForTimeout(80); }
      await page.waitForTimeout(500);
      lcp.push(first); cls.push(await page.evaluate(() => window.__m.cls));
      await ctx.close();
    }
    report(`${name} LCP`, median(lcp), 2500);
    report(`${name} CLS`, median(cls), 0.1, "");
  }

  const actions = [
    ["בחירת מידה", "/products/lava-bracelet", null, (pg) => pg.locator(".size-opt span").nth(1).tap()],
    ["הוספה לסל", "/products/lava-bracelet", (pg) => pg.locator(".size-opt span").nth(1).tap(), (pg) => pg.locator(".buy > button.btn").first().tap()],
    ["פתיחת תפריט", "/", null, (pg) => pg.locator(".menu-btn").tap()],
    ["פתיחת סינון", "/shop", null, (pg) => pg.locator(".filter summary").tap()],
    ["שליחת סינון", "/shop", async (pg) => { await pg.locator(".filter summary").tap(); await pg.locator('select[name="m"]').selectOption("stone"); }, (pg) => pg.locator(".filter form button").tap()],
  ];
  for (const [name, path, before, act] of actions) {
    const delay = [], results = [];
    for (let i = 0; i < 3; i++) {
      const { ctx, page } = await open(browser, null);
      await page.goto(B + path, { waitUntil: "networkidle", timeout: 60000 });
      if (before) { await before(page); await page.waitForTimeout(400); }
      await page.evaluate(() => { window.__m.events = []; window.addEventListener("pagehide", () => sessionStorage.setItem("__ev", JSON.stringify(window.__m.events))); });
      const t = Date.now();
      await act(page);
      if (name === "שליחת סינון") {
        await page.waitForURL("**m=stone**"); await page.locator(".grid .pcard").first().waitFor();
        results.push(Date.now() - t);
        delay.push(Math.max(0, ...JSON.parse((await page.evaluate(() => sessionStorage.getItem("__ev"))) || "[]")));
      } else {
        await page.waitForTimeout(800);
        delay.push(Math.max(0, ...(await page.evaluate(() => window.__m.events))));
      }
      await ctx.close();
    }
    report(`${name}: תגובה`, median(delay), 200);
    if (results.length) report(`${name}: עדכון תוצאות`, median(results), 1000);
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
