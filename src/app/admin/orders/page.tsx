import { TODO_WHERE, todoSort } from "@/lib/todo";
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
  const status = searchParams.status ?? "";
  const todo = !status && !q; // חיפוש בלי בחירת סטטוס עובר על כל ההזמנות
  const found = await db.order.findMany({
    where: {
      ...(todo ? TODO_WHERE : {}),
      ...(status in STATUSES ? { status } : {}),
      ...(q ? { OR: ["number", "customerName", "email", "phone", "city"].map((f) => ({ [f]: { contains: q, mode: "insensitive" as const } })) } : {}),
    },
    orderBy: { createdAt: "desc" }, include: { items: true }, ...(todo ? {} : { take: 300 }),
  });
  const orders = todo ? todoSort(found) : found;
  return (
    <>
      <div className="row-between"><h1 style={{ margin: 0 }}>הזמנות</h1><a className="btn secondary small" href="/admin/export">ייצוא ל-CSV</a></div>
      <form className="toolbar" method="get" style={{ marginTop: 16 }}>
        <label className="sr-only" htmlFor="oq">חיפוש</label>
        <input id="oq" type="search" name="q" defaultValue={q} placeholder="מספר, שם, טלפון, עיר" />
        <label className="sr-only" htmlFor="ost">סטטוס</label>
        <select id="ost" name="status" defaultValue={searchParams.status ?? ""}><option value="">לטיפול</option><option value="all">כל ההזמנות</option>{Object.entries(STATUSES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}</select>
        <button className="btn secondary">סינון</button>
      </form>
      <p className="muted">{todo ? `לטיפול: ${orders.length}` : `${orders.length} הזמנות`}{!todo && <> · <Link href="/admin/orders" className="ul">לטיפול</Link></>}{todo && <> · <Link href="/admin/orders?status=all" className="ul">כל ההזמנות</Link></>}</p>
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
