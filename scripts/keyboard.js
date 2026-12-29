/**
 * קנייה מלאה במקלדת בלבד, ב-390 וב-1280: בית → מוצר → מידה → הוספה → סל → שליחה → דף ההזמנה.
 * בודק לכל פקד בפוקוס שיש מסגרת נראית (ניגודיות 3:1) ושהסדר לפי הסדר החזותי.
 * הרצה:  NODE_PATH=$(npm root -g) node scripts/keyboard.js [http://localhost:3000]
 */
const { chromium } = require("playwright");
const B = process.argv[2] || "http://localhost:3000";

/** בתוך הדף: תיאור הפקד בפוקוס, מיקומו, וניגודיות המסגרת מול הרקע. */
function probe() {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => [r, g, b].map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const box = el.matches(".size-opt input") ? el.nextElementSibling : el;
  const st = getComputedStyle(box);
  let color = null;
  if (st.outlineStyle !== "none" && parseFloat(st.outlineWidth) >= 1) color = rgb(st.outlineColor);
  let bg = [246, 244, 239];
  for (let n = box.parentElement; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > 0.5) { bg = c; break; } }
  if (box.closest(".hero")) bg = [14, 16, 14];
  const ratio = color ? (Math.max(lum(color), lum(bg)) + 0.05) / (Math.min(lum(color), lum(bg)) + 0.05) : 0;
  const r = box.getBoundingClientRect();
  // מוסתר: במרכז הפקד נמצא משהו אחר (למשל פס קבוע)
  // בודקים את מרכז החלק הנראה (פקד גבוה יכול להמשיך מתחת למסך)
  const hit = document.elementFromPoint(r.left + r.width / 2, (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight - 1)) / 2);
  const hidden = !hit || !(box === hit || box.contains(hit) || hit.contains(box) || el.closest("label")?.contains(hit));
  return { name: (el.getAttribute("aria-label") || el.innerText || el.getAttribute("name") || el.tagName).trim().slice(0, 30).replace(/\s+/g, " "), top: r.top + scrollY, left: r.left, right: r.right, hidden, height: r.height, fixed: !!el.closest("header, .buybar, .skip, dialog"), ratio };
}

(async () => {
  const browser = await chromium.launch();
  let failed = 0;
  const fail = (m) => { failed++; console.log("FAIL", m); };
  for (const width of [390, 1280]) {
    const page = await (await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `10.${Date.now() % 250}.${width % 250}.1` }, viewport: { width, height: 844 }, reducedMotion: "reduce" })).newPage();
    let prev = null, steps = 0;
    const bad = new Set();
    const tab = async () => {
      await page.keyboard.press("Tab"); steps++;
      await page.waitForTimeout(150); // הגלילה אל הפקד מסתיימת
      const f = await page.evaluate(probe);
      if (!f) return f;
      if (f.ratio < 3) bad.add(`${f.name} (${f.ratio.toFixed(1)})`);
      if (f.hidden) bad.add(`${f.name} (מוסתר)`);
      // סדר: אין קפיצה אחורה למעלה, ובאותה שורה מימין לשמאל
      if (prev && !prev.fixed && !f.fixed) {
        const sameRow = Math.abs(f.top - prev.top) < Math.min(f.height, prev.height) / 2;
        const twoColumns = f.left >= prev.right - 2 || f.right <= prev.left + 2; // טורים נפרדים
        if (!twoColumns && (f.top < prev.top - Math.max(f.height, prev.height) && !sameRow)) fail(`${width} סדר: "${f.name}" אחרי "${prev.name}" (למעלה)`);
        if (sameRow && f.right > prev.right + 2) fail(`${width} סדר: "${f.name}" מימין ל-"${prev.name}"`);
      }
      prev = f;
      return f;
    };
    const until = async (selector, label) => {
      for (let i = 0; i < 200; i++) {
        await tab();
        if (await page.evaluate((s) => !!document.activeElement?.matches(s), selector)) return true;
      }
      fail(`${width} לא הגענו אל ${label}`); return false;
    };
    const nav = () => { prev = null; };

    await page.goto(B + "/", { waitUntil: "networkidle" });
    await until('a.pcard-link[href="/products/lava-bracelet"]', "מוצר"); await page.keyboard.press("Enter"); await page.waitForURL("**/products/**"); await page.waitForLoadState("networkidle"); nav();
    await until('.size-opt input', "מידה"); await page.keyboard.press("Space"); await page.keyboard.press("ArrowLeft");
    await until('.buy > button.btn', "הוספה"); await page.keyboard.press("Enter"); await page.waitForSelector("dialog.added"); nav();
    await page.keyboard.press("Escape"); await page.waitForTimeout(150);
    if (!(await page.evaluate(() => document.activeElement.matches(".buy > button.btn")))) fail(`${width} Escape לא החזיר את הפוקוס`);
    await page.keyboard.press("Enter"); await page.waitForSelector("dialog.added"); nav();
    await until('dialog.added a[href="/cart"]', "לסל"); await page.keyboard.press("Enter"); await page.waitForURL("**/cart"); await page.waitForSelector("#customerName"); await page.waitForLoadState("networkidle"); nav();
    for (const [id, v] of [["customerName", "בדיקת מקלדת"], ["phone", "0500000000"], ["email", "keys@example.com"], ["address", "א 1"], ["city", "חיפה"]]) { await until("#" + id, id); await page.keyboard.type(v); }
    await until('button[form="checkout"]', "שליחה"); await page.keyboard.press("Enter");
    await page.waitForURL("**/order/**", { timeout: 15000 }).then(() => console.log("ok  ", width, `הזמנה נשלחה במקלדת (${steps} צעדים)`)).catch(() => fail(`${width} לא הגענו לדף ההזמנה`));
    nav(); for (let i = 0; i < 40; i++) await tab();

    // תפריט: Escape סוגר והפוקוס חוזר
    await page.goto(B + "/", { waitUntil: "networkidle" });
    if (await page.locator(".menu-btn").isVisible()) {
      nav(); await until(".menu-btn", "תפריט"); await page.keyboard.press("Enter"); await page.waitForTimeout(200); await page.keyboard.press("Escape"); await page.waitForTimeout(200);
      if (!(await page.evaluate(() => document.activeElement.matches(".menu-btn")))) fail(`${width} תפריט: הפוקוס לא חזר`);
    }
    // שאר הדפים: מעבר על כל הפקדים, מסגרת נראית ולא מוסתרת
    for (const u of ["/shop", "/size-guide", "/contact", "/products/lava-bracelet"]) {
      await page.goto(B + u, { waitUntil: "networkidle" }); nav();
      for (let i = 0; i < 120; i++) { if (!(await tab()) && i > 3) break; }
    }
    if (bad.size) fail(`${width} מסגרת פוקוס חלשה: ${[...bad].join(", ")}`);
    await page.context().close();
  }
  // ניקוי ההזמנות שהבדיקה יצרה
  const { PrismaClient } = require("@prisma/client"); const db = new PrismaClient();
  await db.order.deleteMany({ where: { email: "keys@example.com" } }); await db.$disconnect();
  console.log(failed ? `${failed} ממצאים` : "ללא ממצאים");
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
