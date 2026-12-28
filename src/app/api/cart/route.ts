import { NextResponse } from "next/server";
import { priceLines } from "@/lib/orders";
import { parseLines } from "@/lib/input";

/** חישוב עגלה בשרת (מחירים, מידות, מלאי ומשלוח). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const lines = parseLines(body?.lines);
  if (!lines) return NextResponse.json({ error: "bad request" }, { status: 400 });
  return NextResponse.json(await priceLines(lines));
}
