import { db } from "@/lib/db";
import { shippingPolicy } from "@/lib/pricing";
import { estimateArrival, fmtDate } from "@/lib/delivery";
import { cardcomConfig } from "@/lib/cardcom";
import { readCookie } from "@/lib/input";
import { customerByToken, CUSTOMER_COOKIE } from "@/lib/account";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const promo = await db.promoConfig.findUnique({ where: { id: 1 } }).catch(() => null);
  // הצעת ההרשמה בסל מוצגת רק למי שלא מחובר
  const join = promo?.enabled && !(await customerByToken(readCookie(req, CUSTOMER_COOKIE)).catch(() => null)) ? promo.percent : undefined;
  const d = estimateArrival();
  return Response.json({ gift: !!promo?.giftWrap, join, ...shippingPolicy(), card: !!cardcomConfig(), arrival: d ? fmtDate(d) : null });
}
