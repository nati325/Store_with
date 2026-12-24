/** כל המחירים באגורות וכוללים מע״מ. */
export const VAT_RATE = 0.18;

export function formatILS(agorot: number): string {
  return new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: agorot % 100 === 0 ? 0 : 2 }).format(agorot / 100);
}

/** חלק המע״מ מתוך מחיר שכולל מע״מ (לחשבונית ולתצוגה). */
export const vatPortion = (totalInclVat: number) => totalInclVat - Math.round(totalInclVat / (1 + VAT_RATE));

const envInt = (v: string | undefined, d: number) => { const n = parseInt(v ?? "", 10); return Number.isFinite(n) && n >= 0 ? n : d; };
/** דמי משלוח ומשלוח חינם מעל סכום. ניתן להגדרה ב-.env (באגורות). */
export function shippingPolicy(env: Record<string, string | undefined> = process.env) {
  return { fee: envInt(env.SHIPPING_FEE, 2900), freeOver: envInt(env.FREE_SHIPPING_OVER, 29900) };
}
export function shippingFor(subtotal: number, policy = shippingPolicy()): number {
  if (subtotal <= 0) return 0;
  return policy.freeOver > 0 && subtotal >= policy.freeOver ? 0 : policy.fee;
}
