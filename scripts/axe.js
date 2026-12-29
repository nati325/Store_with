/**
 * סריקת נגישות (WCAG 2.1 A+AA) בכל דפי החנות והניהול, ב-390 וב-1280, כולל חלונות פתוחים ושגיאות.
 * דורש נתונים בניהול (הזמנה, פנייה, המלצה) ו-ADMIN_PASSWORD.
 * הרצה:  NODE_PATH=$(npm root -g) ADMIN_PASSWORD=... node scripts/axe.js [http://localhost:3000]
 */
const { chromium } = require("playwright");
const path = require("path");
const B = process.argv[2] || "http://localhost:3000";
const AXE = path.join(__dirname, "../node_modules/axe-core/axe.min.js");

(async () => {
  const browser = await chromium.launch();
  let violations = 0, scans = 0; const incomplete = new Map();
  for (const width of [390, 1280]) {
    const page = await (await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `10.${Date.now() % 250}.${width % 250}.1` }, viewport: { width, height: 900 }, reducedMotion: "reduce" })).newPage();
    const scan = async (label) => {
      await page.waitForTimeout(250);
      await page.addScriptTag({ path: AXE });
      const r = await page.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }));
      scans++;
      for (const v of r.violations) { violations++; console.log(`FAIL ${width} ${label}: ${v.id} (${v.nodes.length}) ${v.nodes[0].target.join(" ")}`); }
      for (const v of r.incomplete) incomplete.set(v.id, (incomplete.get(v.id) || new Set()).add(`${label}: ${v.nodes[0].target.join(" ")}`));
    };
    const go = async (u, label = u) => { await page.goto(B + u, { waitUntil: "networkidle" }); await scan(label); };

    for (const u of ["/", "/shop", "/products/lava-bracelet", "/collections/gift-for-dad", "/contact", "/size-guide", "/shipping", "/about", "/account", "/terms", "/privacy", "/accessibility", "/nope"]) await go(u);
    await page.goto(B + "/", { waitUntil: "networkidle" }); if (await page.locator(".menu-btn").isVisible()) { await page.locator(".menu-btn").click(); await scan("תפריט פתוח"); }
    await page.goto(B + "/shop", { waitUntil: "networkidle" }); await page.locator(".filter summary").click(); await scan("סינון פתוח");
    await page.goto(B + "/products/lava-bracelet", { waitUntil: "networkidle" });
    await page.locator(".buy > button.btn").first().click(); await scan("שגיאת מידה");
    await page.locator(".size-opt span").nth(1).click(); await page.locator(".buy > button.btn").first().click(); await page.waitForSelector("dialog.added"); await scan("נוסף לסל");
    await go("/cart", "סל");
    await page.$eval("#checkout", (f) => (f.noValidate = true)); await page.locator('button[form="checkout"]').click(); await page.locator("#form-err").waitFor(); await scan("סל עם שגיאה");
    for (const [k, v] of Object.entries({ customerName: "בדיקת נגישות", phone: "0500000000", email: "axe@example.com", address: "א 1", city: "חיפה" })) await page.fill("#" + k, v);
    await page.locator('button[form="checkout"]').click(); await page.waitForURL("**/order/**"); await scan("/order/[number]");

    await go("/admin/login", "כניסה");
    await page.fill("#password", "wrong"); await page.getByRole("button", { name: "כניסה" }).click(); await page.waitForURL("**error**"); await scan("שגיאת כניסה");
    await page.fill("#password", process.env.ADMIN_PASSWORD || ""); await page.getByRole("button", { name: "כניסה" }).click(); await page.waitForURL("**/admin/orders");
    for (const u of ["/admin", "/admin/orders", "/admin/products", "/admin/collections", "/admin/messages", "/admin/social", "/admin/home"]) await go(u);
    await page.goto(B + "/admin/orders?status=all"); const order = await page.locator("a.ocard").first().getAttribute("href");
    await go(order, "הזמנה בניהול"); await go(order + "/invoice", "תעודת משלוח");
    await page.goto(B + "/admin/products"); await go(await page.locator(".prow a").first().getAttribute("href"), "עריכת מוצר");
    await page.getByRole("button", { name: "שמירה" }).click(); await page.locator(".flash p").waitFor(); await scan("הודעת נשמר");
    await page.getByRole("button", { name: "יציאה" }).click();
    await page.context().close();
  }
  // ניקוי ההזמנות שהבדיקה יצרה
  const { PrismaClient } = require("@prisma/client"); const db = new PrismaClient();
  await db.order.deleteMany({ where: { email: "axe@example.com" } }); await db.$disconnect();
  console.log(`\n${scans} סריקות, ${violations} ממצאים`);
  console.log("לבדיקה ידנית (incomplete):");
  for (const [id, where] of incomplete) console.log(` ${id}: ${where.size} מקומות, אלמנטים: ${[...new Set([...where].map((w) => w.split(": ").slice(1).join(": ")))].join(" ; ")}`);
  await browser.close();
  process.exit(violations ? 1 : 0);
})();
