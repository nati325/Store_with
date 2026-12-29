import { NextResponse } from "next/server";
import { hasNul, readCookie } from "@/lib/input";
import { allow, clientIp } from "@/lib/ratelimit";
import { addSubscriber, cookieOptions, createSession, CUSTOMER_COOKIE, MIN_PASSWORD, register } from "@/lib/account";

export async function POST(req: Request) {
  // רק JSON: טופס מאתר אחר לא יכול לשלוח אותו
  if (!req.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });
  if (!allow("register:" + clientIp(req), 8, 60 * 60 * 1000)) return NextResponse.json({ error: "יותר מדי ניסיונות. נסו שוב מאוחר יותר" }, { status: 429 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object" || hasNul(b) || (typeof b.website === "string" && b.website)) return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });
  if (typeof b.email !== "string" || b.email.length > 160 || !/^\S+@\S+\.\S+$/.test(b.email.trim())) return NextResponse.json({ error: "כתובת אימייל לא תקינה", field: "email" }, { status: 400 });
  if (typeof b.password !== "string" || b.password.length < MIN_PASSWORD || b.password.length > 200) return NextResponse.json({ error: `סיסמה של ${MIN_PASSWORD} תווים לפחות`, field: "password" }, { status: 400 });
  const c = await register(b.email, b.password);
  if (!c) return NextResponse.json({ error: "כבר יש חשבון עם הכתובת הזו. אפשר להתחבר.", field: "email", exists: true }, { status: 409 });
  if (b.consent === true) await addSubscriber(c.email);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CUSTOMER_COOKIE, await createSession(c.id), cookieOptions);
  return res;
}
