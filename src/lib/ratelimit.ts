const hits = new Map<string, number[]>();

/** הגבלת קצב בזיכרון (למופע שרת יחיד). מחזיר true אם מותר. */
export function allow(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) { hits.set(key, recent); return false; }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}

/** כתובת הפונה. הערך האחרון ב-X-Forwarded-For נוסף על ידי השרת המתווך; הקודמים נשלטים על ידי הפונה. */
export function clientIp(req: Request): string {
  return req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}
