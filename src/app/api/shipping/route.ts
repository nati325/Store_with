import { shippingPolicy } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export function GET() { return Response.json(shippingPolicy()); }
