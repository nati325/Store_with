/** הצמידים שיש להם הדמיית תלת־ממד: לפי שם קובץ תמונת הדוגמה. תמונות שהועלו בניהול לא מקבלות הדמיה. */
export const BEADS = {
  "lava-bracelet": "lava",
  "tigereye-bracelet": "tiger",
  "wood-bracelet": "wood",
  "onyx-bracelet": "onyx",
} as const;
export type BeadKind = (typeof BEADS)[keyof typeof BEADS];

export function beadKind(imageUrl: string): BeadKind | null {
  const m = imageUrl.match(/^\/images\/products\/([a-z-]+)\.webp$/);
  return m && m[1] in BEADS ? BEADS[m[1] as keyof typeof BEADS] : null;
}
