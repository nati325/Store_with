import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { availableSizes, isAvailable } from "../src/lib/stock";
import { matches } from "../src/lib/filters";
import { todoSort } from "../src/lib/todo";

const p = { inStock: true, sizes: "S,M,L", soldOutSizes: "M", material: "אבן", price: 9900 };

test("מלאי לפי מידה", () => {
  assert.deepEqual(availableSizes(p), ["S", "L"]);
  assert.equal(isAvailable(p), true);
  assert.equal(isAvailable({ ...p, soldOutSizes: "S,M,L" }), false);
  assert.equal(isAvailable({ ...p, inStock: false, soldOutSizes: "" }), false);
  assert.equal(isAvailable({ inStock: true, sizes: "", soldOutSizes: "" }), true);
  assert.equal(matches(p, { size: "M" }), false);
  assert.equal(matches(p, { size: "S", stock: "1" }), true);
  assert.equal(matches({ ...p, soldOutSizes: "S,M,L" }, { stock: "1" }), false);
});

test("לטיפול: שולמו לפני ממתינות", () => {
  assert.deepEqual(todoSort([{ status: "PENDING_PAYMENT" }, { status: "CANCELLED" }, { status: "PAID" }]).map((o) => o.status), ["PAID", "CANCELLED", "PENDING_PAYMENT"]);
});

/** כל פעולת שרת בניהול חייבת לבדוק התחברות בשורה הראשונה שלה (חוץ מכניסה ויציאה). */
test("כל פעולת שרת בניהול דורשת התחברות", () => {
  const files: string[] = [];
  const walk = (d: string) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : files.push(join(d, f))));
  walk("src/app/admin");
  let checked = 0;
  for (const f of files.filter((f) => !/login|logout/.test(f))) {
    const src = readFileSync(f, "utf8");
    if (!src.includes('"use server"')) continue;
    const whole = src.startsWith('"use server"');
    const re = whole ? /export async function (\w+)\([^)]*\)\s*\{\s*([^\n;]*)/g : /async function (\w+)\([^)]*\)\s*\{\s*"use server";\s*([^\n;]*)/g;
    for (const m of src.matchAll(re)) { assert.equal(m[2], "await requireAdmin()", `${f}: ${m[1]}`); checked++; }
    assert.equal((src.match(/"use server"/g) ?? []).length, whole ? 1 : [...src.matchAll(re)].length, f);
  }
  assert.ok(checked >= 12, String(checked));
});
