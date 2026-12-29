/** הערכת תאריך הגעה. ימי עסקים בישראל: ראשון עד חמישי, בלי חגים וערבי חג. */
export function parseMaxDays(s: string): number | null {
  const nums = (s.match(/\d+/g) || []).map(Number).filter((n) => n > 0 && n < 60);
  return nums.length ? Math.max(...nums) : null;
}

// תאריכים בלוח העברי שבהם לא שולחים: ימי טוב וערביהם. חול המועד נספר כיום עסקים.
const CLOSED: Record<string, number[]> = { Tishri: [1, 2, 9, 10, 14, 15, 21, 22], Nisan: [14, 15, 20, 21], Sivan: [5, 6], Elul: [29] };
const hebrew = new Intl.DateTimeFormat("en-US-u-ca-hebrew", { month: "long", day: "numeric", timeZone: "UTC" });

/** d בצהריים לפי UTC, כדי שאזור הזמן של השרת לא ישנה את התאריך. */
export function isBusinessDay(d: Date): boolean {
  const week = d.getUTCDay(); // 5 = שישי, 6 = שבת
  if (week === 5 || week === 6) return false;
  const parts = hebrew.formatToParts(d);
  const month = parts.find((x) => x.type === "month")!.value, day = Number(parts.find((x) => x.type === "day")!.value);
  if (CLOSED[month]?.includes(day)) return false;
  // יום העצמאות: ה׳ באייר, ומוקדם לחמישי או נדחה לשלישי כדי לא לפגוע בשבת
  if (month === "Iyar" && ((day === 5 && week >= 2 && week <= 4) || ((day === 3 || day === 4) && week === 4) || (day === 6 && week === 2))) return false;
  return true;
}

export function addBusinessDays(from: Date, n: number): Date {
  const [y, m, day] = from.toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, day, 12));
  let left = n;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (isBusinessDay(d)) left--;
  }
  return d;
}

/** זמן המשלוח מוגדר ב-SHIPPING_DAYS (למשל "2-4"). */
export const shippingDays = () => process.env.SHIPPING_DAYS || "2-4";
export function estimateArrival(from = new Date(), days = shippingDays()): Date | null {
  const n = parseMaxDays(days);
  return n == null ? null : addBusinessDays(from, n);
}

export const fmtDate = (d: Date) => d.toLocaleDateString("he-IL", { weekday: "short", day: "numeric", month: "numeric", timeZone: "Asia/Jerusalem" });
