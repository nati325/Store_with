import { NextResponse } from "next/server";
import { priceLines } from "@/lib/orders";

/** חישוב עגלה בשרת (מחירים, מידות, מלאי ומשלוח). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.lines)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const lines = body.lines.slice(0, 50).map((l: any) => ({ productId: Number(l.productId), qty: Number(l.qty), variant: String(l.variant ?? "") }));
  return NextResponse.json(await priceLines(lines));
}
