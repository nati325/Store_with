import test from "node:test";
import assert from "node:assert/strict";
import { addBusinessDays, isBusinessDay } from "../src/lib/delivery";
import { validPhone } from "../src/lib/input";
import { productFaq } from "../src/lib/faq";

const at = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d, 12));
test("חגים וערבי חג אינם ימי עסקים", () => {
  // ראש השנה תשפ״ח: 2-3.10.2027, וערב החג 1.10. יום כיפור: 11.10. פסח: 22.4.2027
  for (const d of [at(2027, 10, 3), at(2027, 10, 11), at(2027, 10, 10), at(2027, 4, 21), at(2027, 4, 22), at(2027, 5, 12)]) assert.ok(!isBusinessDay(d), d.toISOString());
  assert.ok(isBusinessDay(at(2027, 10, 5)));
  // יום ראשון 18.4.2027 + 4 ימי עסקים: 19, 20, (21 ערב פסח, 22 פסח, 23-24 סופ״ש), 25, 26
  assert.equal(addBusinessDays(at(2027, 4, 18), 4).getUTCDate(), 26);
});
test("טלפון", () => {
  for (const ok of ["0501234567", "050-123 4567", "+972-50-1234567", "+9720501234567", "03-1234567", "+14155552671"]) assert.ok(validPhone(ok), ok);
  for (const bad of ["000000000", "((((((((((", "123456789", "05012345", "+97212"]) assert.ok(!validPhone(bad), bad);
});
test("שאלת מידה רק לסוג המתאים", () => {
  const q = (k: string) => productFaq(k, false).map((f) => f.q).join();
  assert.ok(q("bracelet").includes("צמיד") && !q("bracelet").includes("שרשרת"));
  assert.ok(q("necklace").includes("שרשרת") && !q("necklace").includes("צמיד"));
  for (const k of ["ring", ""]) assert.ok(!q(k).includes("צמיד") && !q(k).includes("שרשרת"));
});
