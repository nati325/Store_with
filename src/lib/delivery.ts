/** הערכת תאריך הגעה. ימי עסקים בישראל: ראשון עד חמישי. לא מתחשב בחגים, ולכן מוצג כהערכה בלבד. */
export function parseLeadDays(leadTime: string): number | null {
  const nums = (leadTime.match(/\d+/g) || []).map(Number).filter((n) => n > 0 && n < 120);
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

/** ימים לאישור הדמיה + זמן הייצור והמשלוח של המוצר (הערך הגבוה בטווח). */
export const PROOF_DAYS = 2;
export function estimateArrival(leadTime: string, from = new Date()): Date | null {
  const days = parseLeadDays(leadTime);
  return days == null ? null : addBusinessDays(from, PROOF_DAYS + days);
}

export const fmtDate = (d: Date) => d.toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "numeric", timeZone: "Asia/Jerusalem" });
