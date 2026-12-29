import { randomBytes } from "crypto";
import { db } from "./db";
import { site } from "./site";
import { cardcomConfig } from "./cardcom";
import { consentText } from "./promoText";

export const getPromo = async () => (await db.promoConfig.findUnique({ where: { id: 1 } })) ?? { id: 1, enabled: false, percent: 10, days: 14, bundle: false, giftWrap: false };

export const normalizeCode = (v: unknown) => (typeof v === "string" ? v.trim().toUpperCase().slice(0, 20) : "");
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => "SH-" + Array.from(randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join("");

/** ההנחה על המוצרים בלבד, באגורות. */
export const discountFor = (subtotal: number, percent: number) => Math.round((subtotal * percent) / 100);

/** אותה תשובה לכתובת חדשה ולכתובת קיימת. הקוד שייך לכתובת, ולכן אין בו ערך למי שאינו בעליה. */
export async function subscribe(rawEmail: string) {
  const email = rawEmail.trim().toLowerCase().slice(0, 160);
  const promo = await getPromo();
  const expiresAt = new Date(Date.now() + promo.days * 86400000);
  // כתובת קיימת לא משתנה: מי שהוסר לא מוחזר לדיוור על ידי הקלדת הכתובת, וההסכמה המקורית נשמרת
  const s = await db.subscriber.upsert({
    where: { email },
    update: {},
    create: { email, code: newCode(), token: randomBytes(16).toString("hex"), percent: promo.percent, expiresAt, consentText: consentText(site.name), consentAt: new Date() },
  });
  return s.expiresAt < new Date() ? db.subscriber.update({ where: { id: s.id }, data: { expiresAt } }) : s;
}

/** בדיקת קוד לפני הצגת הנחה בסל. הקשר לאימייל ולהזמנה ראשונה נבדק בשליחה. */
export async function findCoupon(code: string) {
  const s = code ? await db.subscriber.findUnique({ where: { code } }) : null;
  if (!s) return { error: "קוד ההנחה לא נמצא" } as const;
  if (s.expiresAt < new Date()) return { error: "תוקף קוד ההנחה פג" } as const;
  // עם סליקה, הזמנה שלא שולמה לא תופסת את הקוד (היא תבוטל בהזמנה החדשה)
  const holding = cardcomConfig() ? ["CANCELLED", "PENDING_PAYMENT"] : ["CANCELLED"];
  if (await db.order.count({ where: { couponKey: code, status: { notIn: holding } } })) return { error: "הקוד כבר נוצל בהזמנה קודמת" } as const;
  return { email: s.email, percent: s.percent } as const;
}

/** מפנה את הקוד להזמנה חדשה. הזמנה שלא שולמה מבוטלת; אם בכל זאת תשולם, היא תסומן לטיפול. */
export async function releaseCoupon(code: string) {
  if (cardcomConfig()) await db.order.updateMany({ where: { couponKey: code, status: "PENDING_PAYMENT" }, data: { status: "CANCELLED", couponKey: null } });
  await db.order.updateMany({ where: { couponKey: code, status: "CANCELLED" }, data: { couponKey: null } });
}

export const normalPhone = (p: string) => p.replace(/\D/g, "").replace(/^972/, "0");

/** עם סליקה נחשבות רק הזמנות ששולמו (תשלום שנכשל לא פוסל). בלי סליקה, כל הזמנה שלא בוטלה. */
export async function hasEarlierOrder(email: string, phone: string) {
  const paidOnly = !!cardcomConfig();
  const rows = await db.$queryRaw<unknown[]>`SELECT 1 FROM "Order"
    WHERE "status" <> 'CANCELLED' AND (${!paidOnly} OR "status" <> 'PENDING_PAYMENT')
    AND (lower("email") = ${email.trim().toLowerCase()} OR regexp_replace(regexp_replace("phone", '[^0-9]', '', 'g'), '^972', '0') = ${normalPhone(phone)})
    LIMIT 1`;
  return rows.length > 0;
}
