import { createHash, randomBytes, scrypt, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { site } from "./site";
import { consentText } from "./promoText";

export const CUSTOMER_COOKIE = "customer";
export const REMEMBER_SECONDS = 180 * 86400;
export const MIN_PASSWORD = 8;
export const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: REMEMBER_SECONDS };

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const derive = (password: string, salt: string) => new Promise<Buffer>((ok, fail) => scrypt(password, salt, 64, (e, k) => (e ? fail(e) : ok(k))));
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}
export async function checkPassword(password: string, stored: string) {
  const [salt, hex] = stored.split(":");
  // גם בלי חשבון מחשבים, כדי שזמן התשובה לא יגלה אם הכתובת רשומה
  const got = await derive(password, salt || "none");
  const want = Buffer.from(hex || "", "hex");
  return want.length === got.length && timingSafeEqual(got, want);
}

export const normalEmail = (v: string) => v.trim().toLowerCase().slice(0, 160);

export async function createSession(customerId: number) {
  await db.customerSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const token = randomBytes(32).toString("hex");
  await db.customerSession.create({ data: { id: sha(token), customerId, expiresAt: new Date(Date.now() + REMEMBER_SECONDS * 1000) } });
  return token;
}
export async function customerByToken(token: string | undefined) {
  if (!token) return null;
  const s = await db.customerSession.findUnique({ where: { id: sha(token) }, include: { customer: true } });
  return s && s.expiresAt > new Date() ? s.customer : null;
}
export const currentCustomer = () => customerByToken(cookies().get(CUSTOMER_COOKIE)?.value);
export async function endCustomerSession(token: string | undefined) {
  if (token) await db.customerSession.deleteMany({ where: { id: sha(token) } });
}

/** הרשמה לדיוור רק למי שסימן. מי שהוסר לא מוחזר אוטומטית. */
export async function addSubscriber(email: string) {
  await db.subscriber.upsert({ where: { email }, update: {}, create: { email, token: randomBytes(16).toString("hex"), consentText: consentText(site.name), consentAt: new Date() } });
}

/** מחזיר null כשכבר יש חשבון עם הכתובת. */
export async function register(email: string, password: string) {
  try { return await db.customer.create({ data: { email: normalEmail(email), passwordHash: await hashPassword(password) } }); }
  catch (e) { if ((e as { code?: string }).code === "P2002") return null; throw e; }
}
export async function passwordLogin(email: string, password: string) {
  const c = await db.customer.findUnique({ where: { email: normalEmail(email) } });
  return (await checkPassword(password, c?.passwordHash ?? "")) ? c : null;
}

export const googleConfig = () => {
  const id = process.env.GOOGLE_CLIENT_ID, secret = process.env.GOOGLE_CLIENT_SECRET;
  return id && secret ? { id, secret } : null;
};

/** הפרטים מגיעים ישירות משרתי Google בחיבור מאובטח; בודקים שהם מיועדים לנו, בתוקף, ושהכתובת אומתה. */
export function googleClaims(idToken: string, clientId: string, now = Date.now()) {
  try {
    const c = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString("utf8"));
    const ok = c.aud === clientId && ["accounts.google.com", "https://accounts.google.com"].includes(c.iss) && c.exp * 1000 > now && c.email_verified === true && typeof c.sub === "string" && typeof c.email === "string";
    return ok ? { sub: c.sub as string, email: normalEmail(c.email) } : null;
  } catch { return null; }
}

export async function googleSignIn({ sub, email }: { sub: string; email: string }) {
  const known = await db.customer.findUnique({ where: { googleId: sub } });
  if (known) return known;
  const same = await db.customer.findUnique({ where: { email } });
  if (!same) return db.customer.create({ data: { email, googleId: sub } });
  // חשבון עם סיסמה לא אומת במייל: ייתכן שמישהו אחר פתח אותו. מבטלים את הסיסמה ואת הכניסות הקודמות
  await db.customerSession.deleteMany({ where: { customerId: same.id } });
  return db.customer.update({ where: { id: same.id }, data: { googleId: sub, passwordHash: "" } });
}
