/** כניסת מנהל וקלט פגום. דורש Postgres:  npm run test:db */
import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/lib/db";
import { attemptLogin, endSession, validSession } from "../src/lib/session";
import { parseId, parseLines } from "../src/lib/input";
import { priceLines } from "../src/lib/orders";
import { POST as cart } from "../src/app/api/cart/route";
import { POST as orders } from "../src/app/api/orders/route";
import { POST as contact } from "../src/app/api/contact/route";

process.env.ADMIN_PASSWORD = "test-password";
const login = async () => { const r = await attemptLogin("test-password"); assert.ok(typeof r !== "string"); return r.token; };
beforeEach(() => db.loginAttempt.deleteMany({}));
after(async () => { await db.loginAttempt.deleteMany({}); await db.$disconnect(); });

test("הניסיון ה-9 נחסם, גם עם הסיסמה הנכונה", async () => {
  for (let i = 0; i < 8; i++) assert.equal(await attemptLogin("wrong"), "wrong");
  assert.equal(await attemptLogin("wrong"), "rate");
  assert.equal(await attemptLogin("test-password"), "rate");
});

test("ניסיונות במקביל לא עוקפים את המגבלה", async () => {
  const r = await Promise.all(Array.from({ length: 30 }, () => attemptLogin("wrong")));
  assert.ok(r.filter((x) => x === "wrong").length <= 8);
});

test("סשן: אקראי, פג תוקף, יציאה והחלפת סיסמה", async () => {
  const a = await login(), b = await login();
  assert.notEqual(a, b);
  assert.equal(await validSession(a), true);
  assert.equal(await validSession("0".repeat(64)), false);
  await endSession(a);
  assert.equal(await validSession(a), false);
  assert.equal(await validSession(b), true);
  process.env.ADMIN_PASSWORD = "changed";
  assert.equal(await validSession(b), false);
  process.env.ADMIN_PASSWORD = "test-password";
  await db.adminSession.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal(await validSession(b), false);
  await db.adminSession.deleteMany({});
});

test("קלט פגום מחזיר 400", async () => {
  const post = async (h: (r: Request) => Promise<Response>, body: string) => (await h(new Request("http://x", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `s${Math.random()}` }, body }))).status;
  const bad = ['null', '{}', '{"lines":[null]}', '{"lines":[{"productId":"abc","qty":1}]}', '{"lines":[{"productId":1e20,"qty":1}]}', '{"lines":[{"productId":1,"qty":1,"variant":{"toString":1}}]}'];
  for (const b of bad) assert.equal(await post(cart, b), 400, b);
  const who = '"customerName":"א","email":"a@b.co","phone":"0500000000","address":"א","city":"ב"';
  assert.equal(await post(orders, `{${who},"lines":[null]}`), 400);
  assert.equal(await post(orders, `{${who},"notes":"\\u0000","lines":[]}`), 400);
  assert.equal(await post(contact, '{"name":"a\\u0000","email":"a@b.co","message":"x"}'), 400);
  assert.equal(await post(contact, '"text"'), 400);
  assert.equal(parseId("abc"), null);
  assert.equal(parseId("99999999999"), null);
  assert.deepEqual(parseLines([{ productId: "3", qty: 2 }]), [{ productId: 3, qty: 2, variant: "" }]);
});

test("בקשות זבל מכתובות אחרות לא חוסמות לקוח אחר", async () => {
  const send = (ip: string) => contact(new Request("http://x", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: '{"name":""}' }));
  for (let i = 0; i < 300; i++) await send(`10.1.${i % 250}.${i}`);
  assert.equal((await send("10.9.9.9")).status, 400);
});

test("שורת סל עם מידה שאזלה נדחית בשרת", async () => {
  const p = await db.product.create({ data: { slug: `zz-size-${Date.now()}`, name: "בדיקת מידה", price: 1000, sizes: "S,M", soldOutSizes: "M" } });
  try {
    const line = (variant: string) => ({ productId: p.id, qty: 1, variant });
    assert.equal((await priceLines([line("S")])).ok, true);
    for (const v of ["M", " M "]) {
      const r = await priceLines([line(v)]);
      assert.equal(r.ok, false);
      assert.equal(r.lines[0].error, "מידה M אזלה");
    }
    const res = await orders(new Request("http://x", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `z${Math.random()}` }, body: JSON.stringify({ customerName: "א", email: "a@b.co", phone: "0500000000", address: "א", city: "ב", lines: [line("M")] }) }));
    assert.equal(res.status, 400);
    await db.product.update({ where: { id: p.id }, data: { soldOutSizes: "S,M" } });
    assert.equal((await priceLines([line("S")])).ok, false);
  } finally {
    await db.product.delete({ where: { id: p.id } });
  }
});

test("חשבון לקוח: סיסמה מוצפנת, כניסה, ו-Google שלא מאפשר השתלטות", async () => {
  const a = await import("../src/lib/account");
  const mail = `acc-${Date.now()}@example.com`;
  try {
    const c = await a.register(mail.toUpperCase(), "password123");
    assert.ok(c && c.email === mail && !c.passwordHash.includes("password123"));
    assert.equal(await a.register(mail, "password123"), null);
    assert.ok(await a.passwordLogin(mail, "password123"));
    assert.equal(await a.passwordLogin(mail, "wrong-password"), null);
    assert.equal(await a.passwordLogin("nobody@example.com", "password123"), null);
    const t = await a.createSession(c!.id);
    assert.equal((await a.customerByToken(t))?.id, c!.id);
    const g = await a.googleSignIn({ sub: "g-" + Date.now(), email: mail });
    assert.equal(g.id, c!.id);
    assert.equal(await a.customerByToken(t), null); // הכניסה של מי שפתח בסיסמה נותקה
    assert.equal(await a.passwordLogin(mail, "password123"), null);
    const jwt = (o: object) => "x." + Buffer.from(JSON.stringify(o)).toString("base64url") + ".y";
    const good = { aud: "id", iss: "https://accounts.google.com", exp: Date.now() / 1000 + 60, email_verified: true, sub: "1", email: "A@B.co" };
    assert.equal(a.googleClaims(jwt(good), "id")?.email, "a@b.co");
    for (const bad of [{ aud: "other" }, { iss: "https://evil" }, { exp: 1 }, { email_verified: false }]) assert.equal(a.googleClaims(jwt({ ...good, ...bad }), "id"), null);
  } finally { await db.customer.deleteMany({ where: { email: mail } }); }
});

test("הנחת הרשמה: רק למחובר, להזמנה הראשונה, פעם אחת, בלי לחייב יותר ממה שהוצג", async () => {
  const a = await import("../src/lib/account");
  const mail = `member-${Date.now()}@example.com`, phone = "05" + String(Date.now()).slice(-8);
  const before = await db.promoConfig.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  await db.promoConfig.update({ where: { id: 1 }, data: { enabled: true, percent: 10, bundle: false } });
  const c = await a.register(mail, "password123");
  const cookie = `customer=${await a.createSession(c!.id)}`;
  const p = await db.product.findFirstOrThrow({ where: { active: true, inStock: true, sizes: "" } });
  let n = 0;
  const post = async (over: Record<string, unknown> = {}, auth = cookie) => {
    const res = await orders(new Request("http://x/api/orders", { method: "POST", headers: { "content-type": "application/json", cookie: auth, "x-forwarded-for": `10.7.0.${++n}` }, body: JSON.stringify({ lines: [{ productId: p.id, qty: 1 }], customerName: "בדיקה", email: mail, phone, address: "א 1", city: "חיפה", ...over }) }));
    return { status: res.status, body: await res.json() };
  };
  const last = () => db.order.findFirstOrThrow({ where: { email: mail }, orderBy: { id: "desc" } });
  try {
    assert.equal((await post({}, "")).status, 200);
    assert.equal((await last()).discount, 0); // לא מחובר
    await db.order.deleteMany({ where: { email: mail } });
    const both = await Promise.all([post({ shownTotal: 1e9 }), post({ shownTotal: 1e9 })]);
    assert.equal(both.filter((r) => r.status === 200).length >= 1, true);
    const list = await db.order.findMany({ where: { email: mail } });
    assert.equal(list.filter((o) => o.discount > 0).length, 1); // פעם אחת גם במקביל
    const o = list.find((x) => x.discount > 0)!;
    assert.equal(o.total, o.subtotal - o.discount + o.shipping);
    const again = await post({ shownTotal: o.total });
    assert.equal(again.status, 409); // הסל הציג הנחה שכבר נוצלה
    assert.equal((await post()).status, 200);
    assert.equal((await last()).discount, 0);
  } finally {
    await db.order.deleteMany({ where: { email: mail } });
    await db.customer.deleteMany({ where: { email: mail } });
    await db.promoConfig.update({ where: { id: 1 }, data: { enabled: before.enabled, percent: before.percent, bundle: before.bundle } });
  }
});

test("אריזת מתנה נשמרת רק כשהיא מוצעת", async () => {
  const p = await db.product.findFirstOrThrow({ where: { active: true, inStock: true, sizes: "" } });
  const mail = `gift-${Date.now()}@example.com`;
  const before = await db.promoConfig.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  const post = (n: number) => orders(new Request("http://x/api/orders", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.8.0.${n}` }, body: JSON.stringify({ lines: [{ productId: p.id, qty: 1 }], customerName: "בדיקה", email: mail, phone: "0509999999", address: "א 1", city: "חיפה", gift: "on", giftNote: "מזל טוב".repeat(50) }) }));
  try {
    for (const [n, on] of [[1, false], [2, true]] as const) {
      await db.promoConfig.update({ where: { id: 1 }, data: { giftWrap: on } });
      assert.equal((await post(n)).status, 200);
      const o = await db.order.findFirstOrThrow({ where: { email: mail }, orderBy: { id: "desc" } });
      assert.equal(o.gift, on);
      assert.equal(o.giftNote.length, on ? 200 : 0);
    }
  } finally {
    await db.order.deleteMany({ where: { email: mail } });
    await db.promoConfig.update({ where: { id: 1 }, data: { giftWrap: before.giftWrap } });
  }
});
