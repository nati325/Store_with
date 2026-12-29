import { randomBytes, timingSafeEqual } from "crypto";
import { sendMail, siteUrl } from "./mail";
import { CUSTOMER_STATUS } from "./statuses";
import { site } from "./site";

export const newToken = () => randomBytes(16).toString("hex");

export function tokenOk(given: unknown, actual: string): boolean {
  if (typeof given !== "string" || !actual || given.length !== actual.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(actual));
}

export const orderLink = (o: { number: string; token: string }) => `${siteUrl()}/order/${o.number}?t=${o.token}`;

/** זיהוי המוכר (אם הוגדר) ותנאי הביטול, בסוף כל מייל ללקוח. */
export function mailFooter(): string {
  const business = [site.businessName, site.businessId && `ח.פ / עוסק ${site.businessId}`, site.businessAddress].filter(Boolean).join(", ");
  const contact = [site.phone, site.email].filter(Boolean).join(" · ");
  return ["", "", "--", business, contact, `ביטול עסקה ומדיניות החזרות: ${siteUrl()}/terms`].filter((l, i) => i < 3 || l).join("\n");
}

type O = { number: string; token: string; email: string; customerName: string; status: string; trackingNumber: string };

export async function sendOrderUpdate(o: O) {
  const lines = [`שלום ${o.customerName},`, "", `ההזמנה ${o.number} עודכנה: ${CUSTOMER_STATUS[o.status] ?? o.status}.`];
  if (o.trackingNumber) lines.push("", `מספר מעקב למשלוח: ${o.trackingNumber}`);
  lines.push("", `פרטי ההזמנה: ${orderLink(o)}`);
  return sendMail({ to: o.email, subject: `עדכון להזמנה ${o.number}`, text: lines.join("\n") + mailFooter() });
}
