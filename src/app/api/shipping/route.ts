import { shippingPolicy } from "@/lib/pricing";
import { estimateArrival, fmtDate } from "@/lib/delivery";
export const dynamic = "force-dynamic";
export function GET() { return Response.json({ ...shippingPolicy(), arrival: (() => { const d = estimateArrival(); return d ? fmtDate(d) : null; })() }); }
