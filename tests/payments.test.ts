/** תשלומים והזמנות מול Cardcom מדומה. דורש Postgres לפי DATABASE_URL:  npm run test:db */
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { db } from "../src/lib/db";
import { addPaymentPage } from "../src/lib/cardcom";
import { priceLines } from "../src/lib/orders";
import { POST as webhook } from "../src/app/api/webhooks/cardcom/route";
import { POST as createOrder } from "../src/app/api/orders/route";

type Lp = { paid?: boolean; amount?: number; order?: string; http?: number; hang?: boolean };
const pages = new Map<string, Lp>();
const logs: string[] = [];
const realLog = console.log, realError = console.error;
let server: http.Server, productId = 0, n = 0;
const lpId = () => `aaaaaaaa-bbbb-cccc-dddd-${String(Date.now()).slice(-8)}${String(n++).padStart(4, "0")}`;

before(async () => {
  server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c)).on("end", () => {
      const p = pages.get(JSON.parse(raw).LowProfileId);
      if (p?.http) { res.writeHead(p.http); return res.end(); }
      if (p?.hang) return req.socket.destroy();
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(p?.paid ? { ResponseCode: 0, ReturnValue: p.order, TranzactionInfo: { ResponseCode: 0, Amount: p.amount! / 100, CoinId: 1 } } : { ResponseCode: 5 }));
    });
  });
  await new Promise<void>((r) => server.listen(0, r));
  Object.assign(process.env, { CARDCOM_TERMINAL: "1000", CARDCOM_API_NAME: "test", CARDCOM_BASE: `http://127.0.0.1:${(server.address() as { port: number }).port}`, ADMIN_EMAIL: "admin@example.com", SMTP_URL: "" });
  console.log = (...a) => { logs.push(a.join(" ")); };
  console.error = () => {};
  productId = (await db.product.create({ data: { slug: `zz-pay-${Date.now()}`, name: "בדיקת תשלום", price: 10000, sizes: "" } })).id;
});

after(async () => {
  console.log = realLog; console.error = realError;
  await db.order.deleteMany({ where: { email: "pay-test@example.com" } });
  await db.product.delete({ where: { id: productId } });
  server.close();
  await db.$disconnect();
});

async function order(ids: string[]) {
  const o = await db.order.create({ data: { number: `T-${Date.now()}-${n++}`, token: "t".repeat(32), customerName: "בדיקה", email: "pay-test@example.com", phone: "0500000000", address: "א", city: "ב", subtotal: 10000, shipping: 0, total: 10000 } });
  for (const id of ids) await addPaymentPage(o.id, id);
  return o;
}
const hook = async (id: string) => (await webhook(new Request("http://x/api/webhooks/cardcom", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `t${n++}` }, body: JSON.stringify({ LowProfileId: id }) }))).status;
const get = (id: number) => db.order.findUniqueOrThrow({ where: { id } });
const mails = (o: { number: string }, part: string) => logs.filter((l) => l.includes(o.number) && l.includes(part)).length;

test("תשלום בדף הישן אחרי ניסיון חוזר מסמן שולם פעם אחת עם מייל אחד", async () => {
  const [a, b] = [lpId(), lpId()];
  const o = await order([a, b]);
  pages.set(a, { paid: true, amount: 10000, order: o.number });
  assert.equal(await hook(a), 200);
  assert.equal(await hook(a), 200);
  const r = await get(o.id);
  assert.equal(r.status, "PAID"); assert.equal(r.paidLpId, a); assert.equal(r.flag, "");
  assert.equal(mails(o, "התקבלה"), 1);
});

test("תשלום בשני הדפים מסומן לטיפול כחיוב כפול", async () => {
  const [a, b] = [lpId(), lpId()];
  const o = await order([a, b]);
  for (const id of [a, b]) pages.set(id, { paid: true, amount: 10000, order: o.number });
  await Promise.all([hook(a), hook(b)]);
  assert.match((await get(o.id)).flag, /חיוב כפול/);
  assert.equal(mails(o, "התקבלה"), 1);
  await hook(b);
  assert.equal(mails(o, "דורש טיפול"), 1);
});

test("תשלום על הזמנה מבוטלת מסומן לטיפול בלי מייל בהכנה", async () => {
  const a = lpId();
  const o = await order([a]);
  await db.order.update({ where: { id: o.id }, data: { status: "CANCELLED" } });
  pages.set(a, { paid: true, amount: 10000, order: o.number });
  assert.equal(await hook(a), 200);
  const r = await get(o.id);
  assert.equal(r.status, "CANCELLED"); assert.match(r.flag, /מבוטלת/);
  assert.equal(mails(o, "התקבלה"), 0);
});

test("סכום או מספר הזמנה לא תואמים לא מסמנים שולם", async () => {
  const [a, b] = [lpId(), lpId()];
  const o = await order([a, b]);
  pages.set(a, { paid: true, amount: 100, order: o.number });
  pages.set(b, { paid: true, amount: 10000, order: "SH-OTHER" });
  assert.equal(await hook(a), 200);
  assert.equal(await hook(b), 200);
  assert.equal((await get(o.id)).paidAt, null);
});

test("כשל מול Cardcom מחזיר 5xx; תשלום שלא הושלם או מזהה לא מוכר מחזירים 200", async () => {
  const [a, b, c] = [lpId(), lpId(), lpId()];
  await order([a, b, c]);
  pages.set(a, { http: 503 });
  pages.set(b, { hang: true });
  assert.ok((await hook(a)) >= 500);
  assert.ok((await hook(b)) >= 500);
  assert.equal(await hook(c), 200);
  assert.equal(await hook(lpId()), 200);
});

const send = (body: object) => createOrder(new Request("http://x/api/orders", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `o${n++}` }, body: JSON.stringify(body) }));

test("שליחה חוזרת של אותה בקשה לא יוצרת הזמנה כפולה, גם במקביל", async () => {
  process.env.CARDCOM_TERMINAL = "";
  const body = { customerName: "בדיקה", email: "pay-test@example.com", phone: "0500000000", address: "א 1", city: "ב", requestId: `req-${Date.now()}-abcdefgh`, lines: [{ productId, qty: 1, variant: "" }] };
  const rs = await Promise.all([send(body), send(body), send(body)]);
  rs.push(await send(body));
  const numbers = new Set(await Promise.all(rs.map(async (r) => (await r.json()).number)));
  assert.equal(numbers.size, 1);
  assert.equal(await db.order.count({ where: { request: { id: body.requestId } } }), 1);
  process.env.CARDCOM_TERMINAL = "1000";
});

test("שתי שורות של 20 מאותו מוצר ומידה נדחות", async () => {
  const two = [{ productId, qty: 20, variant: "" }, { productId, qty: 20, variant: "" }];
  assert.equal((await priceLines(two)).ok, false);
  assert.equal((await send({ customerName: "בדיקה", email: "pay-test@example.com", phone: "0500000000", address: "א", city: "ב", lines: two })).status, 400);
  assert.equal((await priceLines([{ productId, qty: 20, variant: "" }])).ok, true);
});

test("סימון ידני ואז תשלום בכרטיס לא נרשם כחיוב כפול; דגל שטופל לא חוזר", async () => {
  const a = lpId();
  const o = await order([a]);
  await db.order.update({ where: { id: o.id }, data: { status: "PAID", paidAt: new Date(), paidAmount: 10000 } });
  pages.set(a, { paid: true, amount: 10000, order: o.number });
  await hook(a);
  const flag = (await get(o.id)).flag;
  assert.match(flag, /ידנית/); assert.doesNotMatch(flag, /חיוב כפול/);
  await db.order.update({ where: { id: o.id }, data: { flag: "טופל: " + flag } });
  await hook(a);
  assert.match((await get(o.id)).flag, /^טופל/);
  assert.equal(mails(o, "דורש טיפול"), 1);
});
