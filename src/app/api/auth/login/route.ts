import { NextResponse } from "next/server";
import { hasNul, readCookie } from "@/lib/input";
import { allow, clientIp } from "@/lib/ratelimit";
import { cookieOptions, createSession, CUSTOMER_COOKIE, normalEmail, passwordLogin } from "@/lib/account";

export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b.email !== "string" || typeof b.password !== "string" || b.password.length > 200 || hasNul(b)) return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });
  const wait = 15 * 60 * 1000;
  if (!allow("login-ip:" + clientIp(req), 20, wait) || !allow("login:" + normalEmail(b.email), 8, wait)) return NextResponse.json({ error: "יותר מדי ניסיונות. נסו שוב בעוד רבע שעה" }, { status: 429 });
  const c = await passwordLogin(b.email, b.password);
  if (!c) return NextResponse.json({ error: "אימייל או סיסמה לא נכונים", field: "password" }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CUSTOMER_COOKIE, await createSession(c.id), cookieOptions);
  return res;
}
