import { db } from "@/lib/db";
import { shippingPolicy } from "@/lib/pricing";
import { estimateArrival, fmtDate } from "@/lib/delivery";
import { cardcomConfig } from "@/lib/cardcom";
export const dynamic = "force-dynamic";
export async function GET() { const promo = await db.promoConfig.findUnique({ where: { id: 1 }, select: { giftWrap: true } }).catch(() => null); return Response.json({ gift: !!promo?.giftWrap, ...shippingPolicy(), card: !!cardcomConfig(), arrival: (() => { const d = estimateArrival(); return d ? fmtDate(d) : null; })() }); }
