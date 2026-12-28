export const WRIST_KEY = "wrist-cm";
export const WRIST_MIN = 15;
export const WRIST_MAX = 20;

/** המקור היחיד למידות צמיד: הטבלה, כלי המדידה וההמלצה בדף המוצר נגזרים מכאן. */
export const BRACELET_SIZES = [
  { size: "S", from: 15, to: 16.5, length: 17 },
  { size: "M", from: 17, to: 18.5, length: 19 },
  { size: "L", from: 19, to: 20, length: 21 },
];

/** היקף בקפיצות של חצי ס״מ. מחוץ לטווח: null. */
export function braceletFor(wrist: number) {
  if (!(wrist >= WRIST_MIN && wrist <= WRIST_MAX)) return null;
  return BRACELET_SIZES.find((s) => wrist <= s.to) ?? null;
}
