import { db } from "@/lib/db";
import { isAdmin } from "@/lib/admin";
import { toCsv } from "@/lib/csv";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const orders = await db.order.findMany({ orderBy: { createdAt: "desc" }, include: { items: true } });
  const rows: unknown[][] = [["מספר", "תאריך", "סטטוס", "שם", "טלפון", "אימייל", "כתובת", "עיר", "פריטים", "משלוח", "הנחה", "סוג הנחה", "סה״כ", "מספר מעקב", "מתנה", "ברכה"]];
  for (const o of orders) rows.push([o.number, o.createdAt.toISOString(), o.status, o.customerName, o.phone, o.email, o.address, o.city, o.items.map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ""} x${i.qty}`).join("; "), o.shipping / 100, o.discount / 100, o.discountLabel, o.total / 100, o.trackingNumber, o.gift ? "כן" : "", o.giftNote]);
  return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="orders.csv"', "cache-control": "no-store" } });
}
