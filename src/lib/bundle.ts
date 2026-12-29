import { categorySlug } from "./catalog";

export const BUNDLE_NAME = "3 במחיר 2 על צמידים";
const SLUGS = ["bead-bracelets", "leather-rope"];

/** מוצר משתתף: צמיד שלא נמצא כבר במבצע. */
export const inBundle = (p: { category: string; price: number; compareAtPrice: number }) => SLUGS.includes(categorySlug(p.category)) && !(p.compareAtPrice > p.price);

/** על כל שלוש יחידות משתתפות, יחידה אחת חינם: הזולות ביותר. */
export function bundleDiscount(units: { price: number; qty: number }[]) {
  const all = units.flatMap((u) => Array<number>(u.qty).fill(u.price)).sort((a, b) => a - b);
  return { discount: all.slice(0, Math.floor(all.length / 3)).reduce((s, v) => s + v, 0), oneShort: all.length % 3 === 2 };
}
