import { NextResponse } from "next/server";
import { priceLines } from "@/lib/orders";
import { parseLines } from "@/lib/input";
import { findCoupon, normalizeCode } from "@/lib/promo";
import { allow, clientIp } from "@/lib/ratelimit";

/** חישוב עגלה בשרת (מחירים, מידות, מלאי ומשלוח). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const lines = parseLines(body?.lines);
  if (!lines) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const code = normalizeCode(body?.coupon);
  if (!code) return NextResponse.json(await priceLines(lines));
  if (!allow("coupon:" + clientIp(req), 200, 60 * 60 * 1000)) return NextResponse.json({ ...(await priceLines(lines)), couponError: "יותר מדי ניסיונות. נסו שוב מאוחר יותר" });
  const c = await findCoupon(code);
  return NextResponse.json("error" in c ? { ...(await priceLines(lines)), couponError: c.error } : { ...(await priceLines(lines, c.percent)), percent: c.percent });
}
