import type { InLine } from "./orders";

const MAX_ID = 2 ** 31 - 1;

/** מזהה מספרי מהכתובת, או null אם אינו תקין. */
export function parseId(v: string): number | null {
  const n = /^\d{1,10}$/.test(v) ? Number(v) : 0;
  return n > 0 && n <= MAX_ID ? n : null;
}

/** שורות סל מהלקוח, או null אם אחת מהן פגומה. */
export function parseLines(raw: unknown): InLine[] | null {
  if (!Array.isArray(raw)) return null;
  const lines: InLine[] = [];
  for (const l of raw.slice(0, 50)) {
    if (!l || typeof l !== "object") return null;
    const { productId, qty, variant } = l as Record<string, unknown>;
    const id = typeof productId === "number" || typeof productId === "string" ? parseId(String(productId)) : null;
    if (id === null || (variant !== undefined && variant !== null && typeof variant !== "string")) return null;
    lines.push({ productId: id, qty: typeof qty === "number" || typeof qty === "string" ? Number(qty) : 0, variant: typeof variant === "string" ? variant : "" });
  }
  return lines;
}

/** Postgres לא מקבל תו NUL בטקסט. */
export const hasNul = (body: object) => Object.values(body).some((v) => typeof v === "string" && v.includes("\u0000"));
