import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { readCookie } from "@/lib/input";
import { memberPercent } from "@/lib/promo";
import { customerByToken, CUSTOMER_COOKIE } from "@/lib/account";
export const dynamic = "force-dynamic";

/** פרטים למילוי טופס ההזמנה: האימייל של החשבון, והכתובת מההזמנה האחרונה שנעשתה מהחשבון. */
export async function GET(req: Request) {
  const c = await customerByToken(readCookie(req, CUSTOMER_COOKIE));
  if (!c) return NextResponse.json({});
  const o = await db.order.findFirst({ where: { customerId: c.id }, orderBy: { id: "desc" }, select: { customerName: true, phone: true, address: true, city: true } });
  return NextResponse.json({ email: c.email, percent: await memberPercent(c), ...(o ?? {}) }, { headers: { "cache-control": "no-store" } });
}
