import { validPhone } from "@/lib/input";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hasNul } from "@/lib/input";
import { allow, clientIp } from "@/lib/ratelimit";
import { sendMail, siteUrl } from "@/lib/mail";

export async function POST(req: Request) {
  if (!allow("contact:" + clientIp(req), 5, 60 * 60 * 1000)) return NextResponse.json({ error: "יותר מדי פניות. נסו שוב מאוחר יותר" }, { status: 429 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object" || hasNul(b)) return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });
  if (typeof b.website === "string" && b.website) return NextResponse.json({ ok: true });
  const s = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const d = { name: s(b.name, 120), email: s(b.email, 160), phone: s(b.phone, 30), message: s(b.message, 2000), product: s(b.product, 160) };
  if (d.phone && !validPhone(d.phone)) return NextResponse.json({ error: "מספר טלפון לא תקין", field: "phone" }, { status: 400 });
  if (!d.name || !d.message) return NextResponse.json({ error: "נא למלא שם והודעה", field: !d.name ? "name" : "message" }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(d.email)) return NextResponse.json({ error: "כתובת אימייל לא תקינה", field: "email" }, { status: 400 });
  await db.contactMessage.create({ data: d });
  await sendMail({ to: process.env.ADMIN_EMAIL || "", subject: `פנייה חדשה מ-${d.name}`, text: `${d.name} ${d.email} ${d.phone}\n${d.product}\n\n${d.message}\n\n${siteUrl()}/admin/messages` });
  return NextResponse.json({ ok: true });
}
