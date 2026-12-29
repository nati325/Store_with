import { db } from "@/lib/db";
import { isAdmin } from "@/lib/admin";
import { toCsv } from "@/lib/csv";
import { siteUrl } from "@/lib/mail";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const subs = await db.subscriber.findMany({ where: { unsubscribedAt: null }, orderBy: { id: "desc" } });
  const rows: unknown[][] = [["אימייל", "תאריך הסכמה", "נוסח ההסכמה", "קישור הסרה"]];
  for (const s of subs) rows.push([s.email, s.consentAt.toISOString(), s.consentText, `${siteUrl()}/unsubscribe?t=${s.token}`]);
  return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="subscribers.csv"', "cache-control": "no-store" } });
}
