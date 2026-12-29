import { test } from "node:test";
import { bundleDiscount, inBundle } from "./bundle";
import assert from "node:assert/strict";
import { allow } from "./ratelimit";
import { csvCell, toCsv } from "./csv";
import { tokenOk, newToken } from "./orderMail";
import { documentLines, buildCreateBody, verifyResult } from "./cardcom";
import { runtimeDbUrl, directDbUrl } from "./dburl";
import { addBusinessDays, estimateArrival, parseMaxDays } from "./delivery";

test("הגבלת קצב", () => {
  const t0 = 1_000_000;
  assert.ok(allow("k1", 2, 1000, t0)); assert.ok(allow("k1", 2, 1000, t0 + 1));
  assert.ok(!allow("k1", 2, 1000, t0 + 2)); assert.ok(allow("k1", 2, 1000, t0 + 1500));
});
test("CSV מוגן מהזרקת נוסחאות", () => {
  assert.equal(csvCell("=1+1"), `"'=1+1"`); assert.equal(csvCell('a"b'), `"a""b"`); assert.ok(toCsv([["א"]]).startsWith("\uFEFF"));
});
test("טוקן הזמנה", () => {
  const t = newToken(); assert.equal(t.length, 32); assert.ok(tokenOk(t, t)); assert.ok(!tokenOk("x", t)); assert.ok(!tokenOk(undefined, t)); assert.ok(!tokenOk(t, ""));
});

const cfg = { terminal: 1000, apiName: "demo", base: "https://x", docType: "TaxInvoiceAndReceipt" };
const ord = { number: "SH-1", token: "t".repeat(32), customerName: "דני", email: "d@x.co", phone: "0501234567", address: "הרצל 1", city: "חיפה",
  shipping: 2900, total: 12900 * 2 + 9900 + 2900, items: [{ name: "שרשרת", variant: "50", qty: 2, unitPrice: 12900 }, { name: "צמיד", variant: "M", qty: 1, unitPrice: 9900 }] };
test("Cardcom: שורות המסמך (כולל משלוח) שוות לסכום החיוב", () => {
  const lines = documentLines(ord);
  assert.equal(lines.length, 3);
  assert.equal(lines[0].Description, "שרשרת (50)");
  assert.equal(Math.round(lines.reduce((s, l) => s + l.TotalLineCost * 100, 0)), ord.total);
  assert.equal(documentLines({ ...ord, shipping: 0 }).length, 2);
});
test("Cardcom: גוף הבקשה", () => {
  const b: any = buildCreateBody(ord, cfg, "https://shop.example");
  assert.equal(b.Amount, ord.total / 100); assert.equal(b.ReturnValue, "SH-1"); assert.equal(b.Document.Name, "דני"); assert.equal(b.Document.City, "חיפה");
  assert.ok(b.SuccessRedirectUrl.includes("/order/SH-1?t=") && b.SuccessRedirectUrl.endsWith("&paid=1"));
  assert.equal(buildCreateBody(ord, { ...cfg, docType: "" }, "https://s").Document, undefined);
});
test("Cardcom: אימות תשלום", () => {
  const good = { ResponseCode: 0, ReturnValue: "SH-1", TranzactionInfo: { ResponseCode: 0, Amount: ord.total / 100, CoinId: 1 }, DocumentInfo: { DocumentUrl: "https://inv/1", DocumentNumber: 7 } };
  const o = { number: "SH-1", total: ord.total };
  assert.ok(verifyResult(good, o).ok);
  assert.ok(!verifyResult({ ...good, ReturnValue: "SH-2" }, o).ok);
  assert.ok(!verifyResult({ ...good, TranzactionInfo: { ...good.TranzactionInfo, Amount: 1 } }, o).ok);
  assert.ok(!verifyResult({ ...good, TranzactionInfo: { ...good.TranzactionInfo, ResponseCode: 5 } }, o).ok);
  assert.ok(!verifyResult(null, o).ok);
});
test("כתובת מסד מכל שם משתנה", () => {
  const A = "postgresql://u:p@pool/db", B = "postgresql://u:p@direct/db";
  assert.equal(runtimeDbUrl({ STORAGE_POSTGRES_URL: A, STORAGE_POSTGRES_URL_NON_POOLING: B }), A);
  assert.equal(directDbUrl({ DATABASE_URL: A, DATABASE_URL_UNPOOLED: B }), B);
  assert.equal(runtimeDbUrl({ FOO: "x" }), "");
});
test("תאריך הגעה בימי עסקים (א׳-ה׳)", () => {
  const thu = new Date(2026, 11, 24);
  assert.equal(parseMaxDays("2-4"), 4);
  assert.equal(addBusinessDays(thu, 1).getDay(), 0);
  assert.equal(estimateArrival(thu, "2-4")!.getDate(), 30); // א׳ 27, ב׳ 28, ג׳ 29, ד׳ 30
});
test("Cardcom: עם הנחה סכום השורות עדיין שווה לחיוב, בלי שורה שלילית", () => {
  const lines = documentLines({ ...ord, discount: 3570 });
  assert.equal(Math.round(lines.reduce((s, l) => s + l.TotalLineCost * 100, 0)), ord.total - 3570);
  assert.ok(lines.every((l) => l.UnitCost > 0 && Math.round(l.UnitCost * l.Quantity * 100) === Math.round(l.TotalLineCost * 100)));
});
test("3 במחיר 2: הזול מכל שלושה חינם", () => {
  assert.equal(bundleDiscount([{ price: 100, qty: 2 }]).discount, 0);
  assert.ok(bundleDiscount([{ price: 100, qty: 2 }]).oneShort);
  assert.equal(bundleDiscount([{ price: 300, qty: 1 }, { price: 100, qty: 1 }, { price: 200, qty: 1 }]).discount, 100);
  assert.equal(bundleDiscount([{ price: 300, qty: 3 }, { price: 100, qty: 3 }]).discount, 200);
  assert.ok(!inBundle({ category: "שרשראות", price: 1, compareAtPrice: 0 }));
  assert.ok(!inBundle({ category: "צמידי עור וחבל", price: 90, compareAtPrice: 100 }));
  assert.ok(inBundle({ category: "צמידי חרוזים", price: 90, compareAtPrice: 0 }));
});
