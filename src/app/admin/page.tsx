import { isAvailable } from "@/lib/stock";
import { TODO_WHERE } from "@/lib/todo";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { STATUSES } from "@/lib/statuses";
import { HANDLED } from "@/lib/cardcom";
import { formatILS } from "@/lib/pricing";

export const dynamic = "force-dynamic";
export default async function Dashboard() {
  await requireAdmin();
  const [byStatus, revenue, msgs, recent, outOfStock] = await Promise.all([
    db.order.groupBy({ by: ["status"], _count: true }),
    db.order.aggregate({ where: { paidAt: { not: null } }, _sum: { paidAmount: true } }),
    db.contactMessage.count({ where: { status: "NEW" } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.product.findMany({ where: { active: true }, select: { inStock: true, sizes: true, soldOutSizes: true } }).then((l) => l.filter((p) => !isAvailable(p)).length),
  ]);
  const recentFlags = await db.order.findMany({ where: { NOT: [{ flag: "" }, { flag: { startsWith: HANDLED } }] }, select: { id: true, number: true, flag: true }, take: 10 });
  const todo = await db.order.count({ where: TODO_WHERE });
  const count = (s: string) => byStatus.find((x) => x.status === s)?._count ?? 0;
  return (
    <>
      <h1>סקירה</h1>
      <div className="stats">
        <Link href="/admin/orders" className="stat todo"><span className="muted">הזמנות לטיפול</span><b>{todo}</b></Link>
        <Link href="/admin/orders?status=PAID" className="stat"><span className="muted">שולמו, לשליחה</span><b>{count("PAID")}</b></Link>
        <Link href="/admin/orders?status=PENDING_PAYMENT" className="stat"><span className="muted">ממתינות לתשלום</span><b>{count("PENDING_PAYMENT")}</b></Link>
        <Link href="/admin/messages" className="stat"><span className="muted">פניות חדשות</span><b>{msgs}</b></Link>
        <div className="stat"><span className="muted">הכנסות (שולמו)</span><b>{formatILS(revenue._sum.paidAmount ?? 0)}</b></div>
        <Link href="/admin/products" className="stat"><span className="muted">מוצרים שאזלו</span><b>{outOfStock}</b></Link>
      </div>
      {recentFlags.map((o) => (<p className="error" key={o.id}><Link href={`/admin/orders/${o.id}`} className="ul">הזמנה {o.number}</Link>: {o.flag}</p>))}
      <h2 style={{ marginTop: 32 }}>הזמנות אחרונות</h2>
      {recent.map((o) => (
        <Link key={o.id} href={`/admin/orders/${o.id}`} className="ocard" style={{ gridTemplateColumns: "1fr 1fr auto" }}>
          <div><span className="num">{o.number}</span> <span className="status" data-s={o.status}>{STATUSES[o.status] ?? o.status}</span></div>
          <div><b>{o.customerName}</b><div className="muted">{o.createdAt.toLocaleString("he-IL")}</div></div>
          <b>{formatILS(o.total)}</b>
        </Link>
      ))}
      {!recent.length && <p className="muted">אין הזמנות עדיין.</p>}
    </>
  );
}
