import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { priceLines } from "@/lib/orders";
import { allow, clientIp } from "@/lib/ratelimit";
import { newToken } from "@/lib/orderMail";
import { siteUrl } from "@/lib/mail";

const VALID_DAYS = 14;

/** יוצר הצעת מחיר משותפת עם מחירים נעולים, לשליחה לאישור. המחירים מחושבים בשרת. */
export async function POST(req: Request) {
  if (!allow("squote:" + clientIp(req), 20, 60 * 60 * 1000)) return NextResponse.json({ error: "יותר מדי בקשות. נסו שוב מאוחר יותר" }, { status: 429 });
  const b = await req.json().catch(() => null);
  if (!b || !Array.isArray(b.lines) || !b.lines.length) return NextResponse.json({ error: "העגלה ריקה" }, { status: 400 });
  const input = b.lines.slice(0, 100).map((l: any) => ({ productId: Number(l.productId), qty: Number(l.qty) }));
  const priced = await priceLines(input);
  if (!priced.ok) return NextResponse.json({ error: "יש בעגלה פריטים לא תקינים" }, { status: 400 });
  const slugs = await db.product.findMany({ where: { id: { in: priced.lines.map((l) => l.productId) } }, select: { id: true, slug: true } });
  const lines = priced.lines.map((l) => ({ productId: l.productId, slug: slugs.find((s) => s.id === l.productId)?.slug ?? "", name: l.name, qty: l.qty, unitPrice: l.unitPrice, lineTotal: l.lineTotal, leadTime: l.leadTime ?? "" }));
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const q = await db.sharedQuote.create({
    data: { token: newToken(), lines, subtotal: priced.subtotal, vat: priced.vat, total: priced.total, company: str(b.company, 120), note: str(b.note, 500), expiresAt: new Date(Date.now() + VALID_DAYS * 86400000) },
  });
  return NextResponse.json({ url: `${siteUrl()}/q/${q.token}`, path: `/q/${q.token}`, expiresAt: q.expiresAt });
}
