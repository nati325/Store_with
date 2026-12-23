import { unitPriceFor, VAT_RATE } from "./pricing";

export const OCCASIONS: Record<string, { label: string; categories: string[] }> = {
  holiday: { label: "מתנה לחג", categories: ["מתנות לחגים", "מתנות לעובדים"] },
  onboarding: { label: "ערכת קליטה לעובד חדש", categories: ["מתנות לעובדים", "מוצרי מותג"] },
  event: { label: "כנס או אירוע", categories: ["ציוד לאירועים", "מוצרי מותג"] },
  clients: { label: "מתנה ללקוחות", categories: ["מתנות לחגים", "מוצרי מותג"] },
};

export const inclVat = (agorot: number) => Math.round(agorot * (1 + VAT_RATE));

type P = { id: number; category: string; basePrice: number; minQty: number; tiers: { minQty: number; unitPrice: number }[] };
export type Match<T> = { p: T; unit: number; unitInclVat: number; fits: boolean; belowMin: boolean; occasionMatch: boolean };

/** מדרג מוצרים לפי: עומד בתקציב ובמינימום, מתאים לאירוע, ומנצל את התקציב הכי טוב. */
export function recommend<T extends P>(products: T[], count: number, budgetInclVat: number, occasion?: string): Match<T>[] {
  const cats = OCCASIONS[occasion ?? ""]?.categories ?? [];
  return products
    .map((p) => {
      const unit = unitPriceFor(p.basePrice, p.tiers, count);
      const unitInclVat = inclVat(unit);
      return { p, unit, unitInclVat, fits: unitInclVat <= budgetInclVat, belowMin: count < p.minQty, occasionMatch: cats.includes(p.category) };
    })
    .sort((a, b) => Number(b.fits && !b.belowMin) - Number(a.fits && !a.belowMin) || Number(b.occasionMatch) - Number(a.occasionMatch) || (a.fits ? b.unitInclVat - a.unitInclVat : a.unitInclVat - b.unitInclVat));
}

type BI = { perRecipient: number; product: P & { name: string } };
/** מחיר חבילה למקבל ולכלל המקבלים, לפי מחירי הכמות של כל רכיב. */
export function bundlePrice(items: BI[], recipients: number) {
  let perRecipient = 0;
  const problems: string[] = [];
  for (const it of items) {
    const qty = it.perRecipient * recipients;
    perRecipient += unitPriceFor(it.product.basePrice, it.product.tiers, qty) * it.perRecipient;
    if (qty < it.product.minQty) problems.push(`${it.product.name}: מינימום ${it.product.minQty} יח׳`);
  }
  return { perRecipient, perRecipientInclVat: inclVat(perRecipient), total: perRecipient * recipients, totalInclVat: inclVat(perRecipient * recipients), problems };
}
