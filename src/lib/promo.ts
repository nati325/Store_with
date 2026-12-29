import { db } from "./db";
import { cardcomConfig } from "./cardcom";

export const getPromo = async () => (await db.promoConfig.findUnique({ where: { id: 1 } })) ?? { id: 1, enabled: false, percent: 10, bundle: false, giftWrap: false };

/** ההנחה על המוצרים בלבד, באגורות. */
export const discountFor = (subtotal: number, percent: number) => Math.round((subtotal * percent) / 100);

export const couponKeyFor = (customerId: number) => `c${customerId}`;
export const normalPhone = (p: string) => p.replace(/\D/g, "").replace(/^972/, "0");

/** עם סליקה נחשבות רק הזמנות ששולמו (תשלום שנכשל לא פוסל). בלי סליקה, כל הזמנה שלא בוטלה. */
export async function hasEarlierOrder(customer: { id: number; email: string }, email = customer.email, phone = "") {
  const paidOnly = !!cardcomConfig();
  const rows = await db.$queryRaw<unknown[]>`SELECT 1 FROM "Order"
    WHERE "status" <> 'CANCELLED' AND (${!paidOnly} OR "status" <> 'PENDING_PAYMENT')
    AND ("customerId" = ${customer.id} OR lower("email") IN (${customer.email}, ${email.trim().toLowerCase()})
      OR (${normalPhone(phone)} <> '' AND regexp_replace(regexp_replace("phone", '[^0-9]', '', 'g'), '^972', '0') = ${normalPhone(phone)}))
    LIMIT 1`;
  return rows.length > 0;
}

/** אחוז ההנחה של לקוח רשום: רק להזמנה הראשונה, ורק כשהמבצע מופעל. */
export async function memberPercent(customer: { id: number; email: string } | null, email?: string, phone?: string) {
  if (!customer) return 0;
  const p = await getPromo();
  return p.enabled && !(await hasEarlierOrder(customer, email, phone)) ? p.percent : 0;
}

/** מפנה את ההנחה להזמנה חדשה. הזמנה שלא שולמה מבוטלת; אם בכל זאת תשולם, היא תסומן לטיפול. */
export async function releaseCoupon(key: string) {
  if (cardcomConfig()) await db.order.updateMany({ where: { couponKey: key, status: "PENDING_PAYMENT" }, data: { status: "CANCELLED", couponKey: null } });
  await db.order.updateMany({ where: { couponKey: key, status: "CANCELLED" }, data: { couponKey: null } });
}
