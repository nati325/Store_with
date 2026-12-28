import test from "node:test";
import assert from "node:assert/strict";
import { BRACELET_SIZES, braceletFor } from "../src/lib/wrist";
import { faq, productFaq, PENDING } from "../src/lib/faq";
import { parseSpec, specRow } from "../src/lib/spec";

test("כל היקף מ-15 עד 20 בקפיצות 0.5 מקבל מידה אחת", () => {
  for (let w = 15; w <= 20; w += 0.5) {
    assert.equal(BRACELET_SIZES.filter((s) => w >= s.from && w <= s.to).length, 1, String(w));
    assert.equal(braceletFor(w), BRACELET_SIZES.find((s) => w >= s.from && w <= s.to));
  }
  assert.equal(braceletFor(14.5), null);
  assert.equal(braceletFor(20.5), null);
  const tight: number[] = [];
  for (let w = 15; w <= 20; w += 0.5) if (braceletFor(w)!.length - w < 1) tight.push(w);
  assert.deepEqual(tight, [16.5, 18.5]); // רשום ב-ROADMAP להחלטת הבעלים
});

test("שאלה בלי אישור לא מוצגת; מאושרת מוצגת בדף הבית ובדף המוצר", () => {
  for (const q of PENDING) {
    assert.ok(!faq(false).some((f) => f.q === q.q));
    assert.ok(!productFaq("bracelet", false).some((f) => f.q === q.q));
  }
  const on = PENDING.map((q) => ({ ...q, approved: true }));
  for (const q of on.filter((q) => q.a)) {
    assert.ok(faq(false, on).some((f) => f.q === q.q));
    assert.ok(productFaq("bracelet", false, on).some((f) => f.q === q.q), q.q);
  }
  assert.ok(!faq(false, on).some((f) => !f.a));
});

test("שורת מפרט: קלט ותצוגה", () => {
  assert.equal(parseSpec(""), null);
  assert.equal(parseSpec("8.5"), 8.5);
  assert.equal(parseSpec("100"), 100);
  for (const bad of ["0", "-1", "abc", "8.55", "101", "1e2"]) assert.equal(parseSpec(bad), undefined, bad);
  assert.equal(specRow({}), "");
  assert.equal(specRow({ beadSize: 8 }), "קוטר חרוז 8 מ״מ");
});
