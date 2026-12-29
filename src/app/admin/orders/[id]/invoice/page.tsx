import { parseId } from "@/lib/input";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { formatILS } from "@/lib/pricing";
import { site } from "@/lib/site";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";
export default async function Slip({ params }: { params: { id: string } }) {
  await requireAdmin();
  const o = await db.order.findUnique({ where: { id: parseId(params.id) ?? 0 }, include: { items: true } });
  if (!o) notFound();
  return (
    <div className="doc">
      <div className="row-between no-print"><PrintButton /></div>
      <p className="muted">{site.name}</p>
      <h1>תעודת משלוח</h1>
      <p>הזמנה <b dir="ltr">{o.number}</b> · {o.createdAt.toLocaleDateString("he-IL")}</p>
      <p><b>{o.customerName}</b><br />{o.address}, {o.city}<br />{o.phone}</p>
      <table className="plain"><thead><tr><th scope="col">פריט</th><th scope="col">מידה</th><th scope="col">כמות</th></tr></thead>
        <tbody>{o.items.map((i) => (<tr key={i.id}><td>{i.name}</td><td>{i.variant || "—"}</td><td>{i.qty}</td></tr>))}</tbody></table>
      {o.gift ? <p><b>הזמנת מתנה: לארוז כמתנה, בלי מחירים.</b>{o.giftNote && <><br />ברכה לצירוף: {o.giftNote}</>}</p> : <>
      {o.discount > 0 && <div className="sum-row"><span>הנחה: {o.discountLabel}</span><span>{formatILS(-o.discount)}</span></div>}
      <div className="sum-row"><span>משלוח</span><span>{o.shipping ? formatILS(o.shipping) : "חינם"}</span></div>
      <div className="sum-row total"><span>{o.paidAt ? "סה״כ ששולם" : "לתשלום (טרם שולם)"}</span><span>{formatILS(o.total)}</span></div>
      </>}
      {o.notes && <p>הערות: {o.notes}</p>}
      <p className="muted">מסמך זה אינו חשבונית מס.</p>
    </div>
  );
}
