import { NextResponse } from "next/server";
import { priceLines } from "@/lib/orders";
import { parseLines } from "@/lib/input";
import { memberPercent } from "@/lib/promo";
import { customerByToken, CUSTOMER_COOKIE } from "@/lib/account";
import { readCookie } from "@/lib/input";

/** חישוב עגלה בשרת (מחירים, מידות, מלאי, משלוח והנחות). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const lines = parseLines(body?.lines);
  if (!lines) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const percent = body.noMember ? 0 : await memberPercent(await customerByToken(readCookie(req, CUSTOMER_COOKIE)));
  return NextResponse.json({ ...(await priceLines(lines, percent)), percent: percent || undefined });
}
