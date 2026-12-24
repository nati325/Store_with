/** הערכת תאריך הגעה. ימי עסקים בישראל: ראשון עד חמישי. לא מתחשב בחגים, ולכן מוצג כהערכה. */
export function parseMaxDays(s: string): number | null {
  const nums = (s.match(/\d+/g) || []).map(Number).filter((n) => n > 0 && n < 60);
  return nums.length ? Math.max(...nums) : null;
}

export function addBusinessDays(from: Date, n: number): Date {
  const d = new Date(from);
  let left = n;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay(); // 5 = שישי, 6 = שבת
    if (day !== 5 && day !== 6) left--;
  }
  return d;
}

/** זמן המשלוח מוגדר ב-SHIPPING_DAYS (למשל "2-4"). */
export const shippingDays = () => process.env.SHIPPING_DAYS || "2-4";
export function estimateArrival(from = new Date(), days = shippingDays()): Date | null {
  const n = parseMaxDays(days);
  return n == null ? null : addBusinessDays(from, n);
}

export const fmtDate = (d: Date) => d.toLocaleDateString("he-IL", { day: "numeric", month: "numeric", timeZone: "Asia/Jerusalem" });
