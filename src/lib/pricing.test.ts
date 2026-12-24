import { test } from "node:test";
import assert from "node:assert/strict";
import { shippingFor, shippingPolicy, vatPortion, formatILS } from "./pricing";
import { parseSizes, sizeLabel } from "./sizes";

test("משלוח: דמי משלוח, ומשלוח חינם מעל הסף", () => {
  const pol = { fee: 2900, freeOver: 29900 };
  assert.equal(shippingFor(0, pol), 0);
  assert.equal(shippingFor(12900, pol), 2900);
  assert.equal(shippingFor(29900, pol), 0);
  assert.equal(shippingFor(50000, { fee: 2900, freeOver: 0 }), 2900); // בלי סף: תמיד משלוח
  assert.deepEqual(shippingPolicy({ SHIPPING_FEE: "1500", FREE_SHIPPING_OVER: "20000" }), { fee: 1500, freeOver: 20000 });
  assert.deepEqual(shippingPolicy({ SHIPPING_FEE: "abc" }), { fee: 2900, freeOver: 29900 });
});
test("מע״מ מתוך מחיר כולל", () => {
  assert.equal(vatPortion(11800), 1800);
  assert.equal(vatPortion(12900), 1968);
});
test("פורמט מחיר", () => {
  assert.ok(formatILS(12900).includes("129"));
  assert.ok(formatILS(12950).includes("129.50"));
});
test("מידות", () => {
  assert.deepEqual(parseSizes(" S, M ,L,"), ["S", "M", "L"]);
  assert.equal(sizeLabel("necklace", "50"), "אורך שרשרת: 50 ס״מ");
  assert.equal(sizeLabel("bracelet", ""), "");
});
