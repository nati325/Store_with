import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatILS, vatPortion } from "@/lib/pricing";
import { tokenOk } from "@/lib/orderMail";
import { CUSTOMER_STATUS } from "@/lib/statuses";
import { cardcomConfig, syncPayment } from "@/lib/cardcom";
import ReorderButton from "@/components/ReorderButton";
import ClearCart from "@/components/ClearCart";
import { retryPayment } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "ההזמנה שלכם", robots: { index: false } };

export default async function OrderPage({ params, searchParams }: { params: { number: string }; searchParams: { t?: string; paid?: string; err?: string } }) {
  const include = { items: { include: { product: { select: { slug: true } } } } };
  let o = await db.order.findUnique({ where: { number: params.number }, include });
  if (!o || !tokenOk(searchParams.t, o.token)) notFound();
  if (searchParams.paid && o.lowProfileId && !o.paidAt && (await syncPayment(o.id)) === "paid") o = (await db.order.findUnique({ where: { number: params.number }, include }))!;
  const paid = !!o.paidAt || ["PAID", "SHIPPED", "DELIVERED"].includes(o.status);
  const cc = !!cardcomConfig();
  const cancelled = o.status === "CANCELLED";
  return (
    <div className="wrap done">
      {paid && !cancelled ? <div className="check" aria-hidden="true">✓</div> : null}
      <h1>{cancelled ? "ההזמנה בוטלה" : paid ? "תודה! ההזמנה התקבלה" : cc ? "ההזמנה ממתינה לתשלום" : "קיבלנו את ההזמנה"}</h1>
      {cancelled && !!o.paidAt && <p className="notice">התקבל תשלום על הזמנה זו. ניצור איתכם קשר לגבי ההחזר.</p>}
      <p className="muted">מספר הזמנה <span className="ordnum">{o.number}</span> · <span className="status" data-s={o.status}>{CUSTOMER_STATUS[o.status] ?? o.status}</span></p>
      {(paid || !cc) && <ClearCart />}
      <p className="muted small">שמרו את הקישור לדף הזה: כאן אפשר לראות את מצב ההזמנה.</p>
      {!paid && searchParams.paid === "0" && <p className="error" role="alert">התשלום לא הושלם. אפשר לנסות שוב.</p>}
      {!paid && searchParams.paid === "1" && <p className="notice" role="status">מאמתים את התשלום מול חברת האשראי. אם לא התעדכן תוך דקה, רעננו את הדף.</p>}
      {searchParams.err === "pay" && <p className="error" role="alert">לא הצלחנו לפתוח את דף התשלום. נסו שוב או כתבו לנו.</p>}
      {!paid && o.status === "PENDING_PAYMENT" && (cc ? (
        <form action={retryPayment}><input type="hidden" name="number" value={o.number} /><input type="hidden" name="token" value={o.token} /><button className="btn">לתשלום מאובטח</button></form>
      ) : <p className="notice">נחזור אליכם לתיאום התשלום בהקדם.</p>)}
      {o.trackingNumber && <p className="notice">מספר מעקב למשלוח: <b dir="ltr">{o.trackingNumber}</b></p>}
      {paid && o.invoiceUrl && <p><a className="btn secondary small" href={o.invoiceUrl} target="_blank" rel="noopener noreferrer">צפייה בחשבונית</a></p>}
      {o.gift && <p className="notice">אריזת מתנה{o.giftNote && <>. ברכה: {o.giftNote}</>}</p>}
      <div className="panel">
        <table className="plain">
          <caption className="sr-only">פריטים בהזמנה</caption>
          <thead><tr><th scope="col">פריט</th><th scope="col">כמות</th><th scope="col">מחיר</th></tr></thead>
          <tbody>{o.items.map((i) => (<tr key={i.id}><td>{i.name}{i.variant && <div className="muted">מידה: {i.variant}</div>}</td><td>{i.qty}</td><td>{formatILS(i.unitPrice * i.qty)}</td></tr>))}</tbody>
        </table>
        {o.discount > 0 && <div className="sum-row"><span>הנחה: {o.discountLabel}</span><span>{formatILS(-o.discount)}</span></div>}
        <div className="sum-row"><span>משלוח</span><span>{o.shipping ? formatILS(o.shipping) : "חינם"}</span></div>
        <div className="sum-row total"><span>סה״כ</span><span>{formatILS(o.total)}</span></div>
        <p className="muted small">כולל מע״מ בסך {formatILS(vatPortion(o.total))}. משלוח אל: {o.address}, {o.city}.</p>
      </div>
      <div className="hero-cta center">
        <ReorderButton items={o.items.map((i) => ({ productId: i.productId, slug: i.product.slug, name: i.name, variant: i.variant, qty: i.qty }))} />
        <Link className="btn" href="/shop">להמשך קנייה</Link>
      </div>
    </div>
  );
}
