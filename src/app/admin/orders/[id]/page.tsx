import { flash } from "@/lib/flash";
import { parseId } from "@/lib/input";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { formatILS } from "@/lib/pricing";
import { STATUSES } from "@/lib/statuses";
import { orderLink, sendOrderUpdate } from "@/lib/orderMail";
import { cardcomConfig, HANDLED, syncPayment } from "@/lib/cardcom";

export const dynamic = "force-dynamic";

async function save(fd: FormData) {
  "use server";
  await requireAdmin();
  const id = Number(fd.get("id")); const status = String(fd.get("status"));
  if (!(status in STATUSES)) return;
  const cur = await db.order.findUniqueOrThrow({ where: { id } });
  const updated = await db.order.update({ where: { id }, data: {
    status, trackingNumber: String(fd.get("trackingNumber") ?? "").trim().slice(0, 60), adminNotes: String(fd.get("adminNotes") ?? "").slice(0, 2000),
    ...(status === "PAID" && !cur.paidAt ? { paidAt: new Date(), paidAmount: cur.total } : {}),
  } });
  if (fd.get("notify") === "on") await sendOrderUpdate(updated);
  flash();
  revalidatePath(`/admin/orders/${id}`);
}
async function resolveFlag(fd: FormData) {
  "use server";
  await requireAdmin();
  const id = Number(fd.get("id"));
  const o = await db.order.findUniqueOrThrow({ where: { id } });
  if (o.flag && !o.flag.startsWith(HANDLED)) await db.order.update({ where: { id }, data: { flag: HANDLED + o.flag } });
  flash("סומן כטופל");
  revalidatePath(`/admin/orders/${id}`);
}
async function checkPayment(fd: FormData) {
  "use server";
  await requireAdmin();
  const id = Number(fd.get("id")); const r = await syncPayment(id);
  revalidatePath(`/admin/orders/${id}`); redirect(`/admin/orders/${id}?pay=${r}`);
}

export default async function AdminOrder({ params, searchParams }: { params: { id: string }; searchParams: { pay?: string } }) {
  await requireAdmin();
  const o = await db.order.findUnique({ where: { id: parseId(params.id) ?? 0 }, include: { items: true } });
  if (!o) notFound();
  return (
    <>
      <p><Link href="/admin/orders" className="muted">← כל ההזמנות</Link></p>
      <div className="row-between">
        <h1 style={{ margin: 0 }}><span dir="ltr">{o.number}</span> <span className="status" data-s={o.status}>{STATUSES[o.status]}</span></h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a className="btn secondary small" href={orderLink(o)} target="_blank" rel="noopener noreferrer">דף הלקוח</a>
          <Link className="btn secondary small" href={`/admin/orders/${o.id}/invoice`}>תעודת משלוח להדפסה</Link>
        </div>
      </div>
      <p className="muted">נוצרה ב-{o.createdAt.toLocaleString("he-IL")}{o.paidAt && ` · שולמה ב-${o.paidAt.toLocaleString("he-IL")}`}</p>
      {o.flag && (o.flag.startsWith(HANDLED)
        ? <p className="muted">{o.flag}</p>
        : <form action={resolveFlag}><input type="hidden" name="id" value={o.id} /><p className="error" role="alert">{o.flag}</p><button className="btn secondary small">סימון כטופל</button></form>)}
      {o.gift && <p className="notice">אריזת מתנה{o.giftNote && <>. ברכה: {o.giftNote}</>}</p>}
      <div className="two-col">
        <div className="panel"><h2 className="h3">משלוח אל</h2>
          <p><b>{o.customerName}</b><br />{o.address}, {o.city}<br /><a href={`tel:${o.phone}`}>{o.phone}</a> · <a href={`mailto:${o.email}`}>{o.email}</a></p>
          {o.notes && <p className="muted">הערות: {o.notes}</p>}
        </div>
        <div className="panel"><h2 className="h3">פריטים</h2>
          <table className="plain"><thead><tr><th scope="col">פריט</th><th scope="col">מידה</th><th scope="col">כמות</th><th scope="col">סה״כ</th></tr></thead>
            <tbody>{o.items.map((i) => (<tr key={i.id}><td>{i.name}</td><td>{i.variant || "—"}</td><td>{i.qty}</td><td>{formatILS(i.unitPrice * i.qty)}</td></tr>))}</tbody></table>
          {o.discount > 0 && <div className="sum-row"><span>הנחה: {o.discountLabel}</span><span>{formatILS(-o.discount)}</span></div>}
          <div className="sum-row"><span>משלוח</span><span>{o.shipping ? formatILS(o.shipping) : "חינם"}</span></div>
          <div className="sum-row total"><span>סה״כ</span><span>{formatILS(o.total)}</span></div>
        </div>
      </div>
      {(cardcomConfig() || o.paidAt) && (
        <div className="panel" style={{ marginTop: 16 }}><h2 className="h3">תשלום</h2>
          {o.paidAt ? <p>שולם {formatILS(o.paidAmount)}{o.invoiceNo && ` · מסמך ${o.invoiceNo}`}{o.invoiceUrl && <> · <a href={o.invoiceUrl} target="_blank" rel="noopener noreferrer">חשבונית</a></>}</p> : <p className="muted">לא אומת תשלום.</p>}
          {searchParams.pay === "pending" && <p className="muted" role="status">לא נמצא תשלום מאומת.</p>}
          {searchParams.pay === "error" && <p className="error" role="alert">הבדיקה מול Cardcom נכשלה.</p>}
          {!o.paidAt && o.lowProfileId && <form action={checkPayment}><input type="hidden" name="id" value={o.id} /><button className="btn secondary small">בדיקת תשלום מול Cardcom</button></form>}
        </div>
      )}
      <form action={save} className="panel" style={{ marginTop: 16 }}>
        <input type="hidden" name="id" value={o.id} />
        <h2 className="h3">טיפול</h2>
        <div className="row">
          <div><label htmlFor="status">סטטוס</label><select id="status" name="status" defaultValue={o.status}>{Object.entries(STATUSES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}</select></div>
          <div><label htmlFor="trackingNumber">מספר מעקב למשלוח</label><input id="trackingNumber" name="trackingNumber" defaultValue={o.trackingNumber} dir="ltr" /></div>
        </div>
        <label htmlFor="adminNotes">הערות פנימיות</label><textarea id="adminNotes" name="adminNotes" rows={3} defaultValue={o.adminNotes} />
        <label className="check-row"><input type="checkbox" name="notify" /> לשלוח ללקוח עדכון באימייל</label>
        <p style={{ marginTop: 16 }}><button className="btn">שמירה</button></p>
      </form>
    </>
  );
}
