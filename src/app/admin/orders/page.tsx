import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { STATUSES } from "@/lib/statuses";
import { HANDLED } from "@/lib/cardcom";
import { formatILS } from "@/lib/pricing";

export const dynamic = "force-dynamic";
export default async function AdminOrders({ searchParams: raw }: { searchParams: Record<string, string | string[] | undefined> }) {
  const searchParams = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as { status?: string; q?: string };
  await requireAdmin();
  const q = (searchParams.q ?? "").trim();
  const orders = await db.order.findMany({
    where: {
      ...(searchParams.status && searchParams.status in STATUSES ? { status: searchParams.status } : {}),
      ...(q ? { OR: ["number", "customerName", "email", "phone", "city"].map((f) => ({ [f]: { contains: q, mode: "insensitive" as const } })) } : {}),
    },
    orderBy: { createdAt: "desc" }, include: { items: true }, take: 300,
  });
  return (
    <>
      <div className="row-between"><h1 style={{ margin: 0 }}>הזמנות</h1><a className="btn secondary small" href="/admin/export">ייצוא ל-CSV</a></div>
      <form className="toolbar" method="get" style={{ marginTop: 16 }}>
        <label className="sr-only" htmlFor="oq">חיפוש</label>
        <input id="oq" type="search" name="q" defaultValue={q} placeholder="מספר, שם, טלפון, עיר" />
        <label className="sr-only" htmlFor="ost">סטטוס</label>
        <select id="ost" name="status" defaultValue={searchParams.status ?? ""}><option value="">כל הסטטוסים</option>{Object.entries(STATUSES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}</select>
        <button className="btn secondary">סינון</button>
      </form>
      {orders.map((o) => (
        <Link key={o.id} href={`/admin/orders/${o.id}`} className="ocard" style={{ gridTemplateColumns: "1fr 1fr auto" }}>
          <div><span className="num">{o.number}</span> <span className="status" data-s={o.status}>{STATUSES[o.status] ?? o.status}</span><div className="muted">{o.createdAt.toLocaleString("he-IL")}</div>{o.flag && !o.flag.startsWith(HANDLED) && <div className="error">דורש טיפול</div>}</div>
          <div><b>{o.customerName}</b> · {o.city}<div className="muted">{o.items.map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ""} ×${i.qty}`).join(", ")}</div></div>
          <b>{formatILS(o.total)}</b>
        </Link>
      ))}
      {!orders.length && <p className="muted">אין הזמנות להצגה.</p>}
    </>
  );
}
