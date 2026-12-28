export const SPEC_FIELDS = [
  { key: "ringWidth", label: "רוחב טבעת" },
  { key: "beadSize", label: "קוטר חרוז" },
  { key: "pendantHeight", label: "גובה תליון" },
  { key: "pendantWidth", label: "רוחב תליון" },
] as const;

export type SpecValues = Partial<Record<(typeof SPEC_FIELDS)[number]["key"], number | null>>;
export const SPEC_ERROR = "מידה במ״מ: מספר גדול מ-0 ועד 100, עם ספרה אחת לכל היותר אחרי הנקודה";

/** ריק = null. קלט לא תקין = undefined. */
export function parseSpec(v: string): number | null | undefined {
  const t = v.trim();
  if (!t) return null;
  const n = /^\d{1,3}(\.\d)?$/.test(t) ? Number(t) : 0;
  return n > 0 && n <= 100 ? n : undefined;
}

export const specRow = (p: SpecValues) => SPEC_FIELDS.filter((f) => p[f.key] != null).map((f) => `${f.label} ${p[f.key]} מ״מ`).join(" · ");
