import { shippingPolicy } from "@/lib/pricing";
import { estimateArrival, fmtDate } from "@/lib/delivery";
import { cardcomConfig } from "@/lib/cardcom";
export const dynamic = "force-dynamic";
export function GET() { return Response.json({ ...shippingPolicy(), card: !!cardcomConfig(), arrival: (() => { const d = estimateArrival(); return d ? fmtDate(d) : null; })() }); }
