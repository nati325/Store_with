import { availableSizes, isAvailable, type Stocked } from "./stock";
/** סינון בחנות. החומר נגזר מטקסט החומר של המוצר. */
export const MATERIALS = [
  { key: "stone", label: "אבן", re: /אבן|אוניקס|עין הנמר/ },
  { key: "wood", label: "עץ וקוקוס", re: /עץ|קוקוס/ },
  { key: "leather", label: "עור", re: /עור/ },
  { key: "rope", label: "חבל", re: /חבל/ },
  { key: "metal", label: "מתכת", re: /פלדה|פלדת|מתכת/ },
] as const;

export const PRICES = [
  { key: "low", label: "עד 100 ₪", min: 0, max: 10000 },
  { key: "mid", label: "100 עד 130 ₪", min: 10001, max: 13000 },
  { key: "high", label: "מעל 130 ₪", min: 13001, max: Infinity },
] as const;

export type Filters = { m?: string; size?: string; price?: string; stock?: string };
type Item = Stocked & { material: string; price: number };

export function matches(p: Item, f: Filters): boolean {
  const m = MATERIALS.find((x) => x.key === f.m);
  if (m && !m.re.test(p.material)) return false;
  if (f.size && !availableSizes(p).includes(f.size)) return false;
  const pr = PRICES.find((x) => x.key === f.price);
  if (pr && (p.price < pr.min || p.price > pr.max)) return false;
  return !(f.stock && !isAvailable(p));
}
