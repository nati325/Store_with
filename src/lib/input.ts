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

/** טלפון ישראלי (נייד, קווי או ‎+972), או מספר בינלאומי אחר שמתחיל ב-+. */
export function validPhone(v: string): boolean {
  if (!/^[0-9+\-\s().]{9,20}$/.test(v)) return false;
  const n = v.replace(/[\-\s().]/g, "").replace(/^(\+|00)972-?0?/, "0");
  if (n.startsWith("+")) return /^\+[1-9]\d{7,14}$/.test(n);
  return /^(0[57]\d{8}|0[23489]\d{7})$/.test(n);
}

export function readCookie(req: Request, name: string): string | undefined {
  return req.headers.get("cookie")?.split(";").map((c) => c.trim()).find((c) => c.startsWith(name + "="))?.slice(name.length + 1);
}
