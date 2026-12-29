import { isAvailable, soldSizes } from "./stock";
import { db } from "./db";
import { discountFor } from "./promo";
import { bundleDiscount, inBundle, isBracelet } from "./bundle";
import { shippingFor } from "./pricing";
import { parseSizes } from "./sizes";

export type InLine = { productId: number; qty: number; variant?: string };
export type PricedLine = { productId: number; slug: string; name: string; variant: string; qty: number; unitPrice: number; lineTotal: number; error?: string };
export const MAX_QTY = 20;

/** מחשב את העגלה בשרת: מחיר, מלאי, מידה תקינה וכמות. הלקוח לא קובע מחיר. */
export async function priceLines(input: InLine[], percent = 0) {
  const products = await db.product.findMany({ where: { id: { in: input.map((l) => l.productId) }, active: true } });
  const lines: PricedLine[] = input.map((l) => {
    const p = products.find((x) => x.id === l.productId);
    const qty = Math.floor(Number(l.qty));
    const variant = typeof l.variant === "string" ? l.variant.trim().slice(0, 20) : "";
    if (!p) return { productId: l.productId, slug: "", name: "מוצר לא זמין", variant, qty, unitPrice: 0, lineTotal: 0, error: "המוצר אינו זמין" };
    const sizes = parseSizes(p.sizes);
    let error: string | undefined;
    if (!p.inStock) error = "אזל מהמלאי";
    else if (soldSizes(p).includes(variant)) error = `מידה ${variant} אזלה`;
    else if (!isAvailable(p)) error = "אזל מהמלאי";
    else if (!(qty >= 1 && qty <= MAX_QTY)) error = `כמות בין 1 ל-${MAX_QTY}`;
    else if (sizes.length && !sizes.includes(variant)) error = "נא לבחור מידה";
    return { productId: p.id, slug: p.slug, name: p.name, variant: sizes.length ? variant : "", qty, unitPrice: p.price, lineTotal: p.price * qty, error };
  });
  // המגבלה חלה על כל השורות יחד של אותו מוצר באותה מידה
  const totals = new Map<string, number>();
  for (const l of lines) totals.set(`${l.productId}|${l.variant}`, (totals.get(`${l.productId}|${l.variant}`) ?? 0) + l.qty);
  for (const l of lines) if (!l.error && totals.get(`${l.productId}|${l.variant}`)! > MAX_QTY) l.error = `כמות בין 1 ל-${MAX_QTY}`;
  const subtotal = lines.reduce((s, l) => s + (l.error ? 0 : l.lineTotal), 0);
  const shipping = shippingFor(subtotal);
  // ההנחה לא משנה את סף המשלוח החינם
  const promo = await db.promoConfig.findUnique({ where: { id: 1 }, select: { bundle: true } });
  const eligible = promo?.bundle ? lines.flatMap((l) => { const p = products.find((x) => x.id === l.productId); return !l.error && p && inBundle(p) ? [{ price: l.unitPrice, qty: l.qty }] : []; }) : [];
  const bundle = bundleDiscount(eligible);
  const saleSkipped = !!promo?.bundle && lines.some((l) => { const p = products.find((x) => x.id === l.productId); return !!p && isBracelet(p) && !inBundle(p); });
  // אין כפל מבצעים: נבחרת ההנחה הגדולה, הנחת ההרשמה לא מצטברת למבצע
  const member = discountFor(subtotal, percent);
  const discount = Math.max(member, bundle.discount);
  const applied: "bundle" | "member" | "" = !discount ? "" : bundle.discount >= member ? "bundle" : "member";
  return { lines, subtotal, shipping, discount, applied, oneShort: bundle.oneShort, saleSkipped, total: subtotal - discount + shipping, ok: lines.length > 0 && lines.every((l) => !l.error) };
}
