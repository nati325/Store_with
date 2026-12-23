import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatILS } from "@/lib/pricing";
import { fmtDate } from "@/lib/delivery";
import { site } from "@/lib/site";
import PrintButton from "@/components/PrintButton";
import OrderFromQuote from "@/components/OrderFromQuote";

export const dynamic = "force-dynamic";
export const metadata = { title: "הצעת מחיר", robots: { index: false } };

type Line = { productId: number; slug: string; name: string; qty: number; unitPrice: number; lineTotal: number; leadTime?: string };

export default async function SharedQuotePage({ params }: { params: { token: string } }) {
  if (!/^[a-f0-9]{32}$/.test(params.token)) notFound();
  const q = await db.sharedQuote.findUnique({ where: { token: params.token } });
  if (!q) notFound();
  const lines = q.lines as unknown as Line[];
  const expired = q.expiresAt < new Date();
  return (
    <div className="wrap">
      <div className="doc">
        <div className="row-between no-print"><PrintButton /></div>
        <p className="muted" style={{ margin: "8px 0 0" }}>{site.name}</p>
        <h1 style={{ fontSize: "2rem" }}>הצעת מחיר{q.company ? ` עבור ${q.company}` : ""}</h1>
        <p className="muted">נוצרה ב-{fmtDate(q.createdAt)} · {expired ? <b className="error">פג תוקף ההצעה ב-{fmtDate(q.expiresAt)}</b> : <>המחירים בתוקף עד {fmtDate(q.expiresAt)}</>}. ההצעה אינה חשבונית מס.</p>
        {q.note && <p className="notice">{q.note}</p>}
        <table className="plain">
          <thead><tr><th>פריט</th><th>כמות</th><th>מחיר ליחידה</th><th>סה״כ</th></tr></thead>
          <tbody>{lines.map((l) => (<tr key={l.productId}><td>{l.name}{l.leadTime && <div className="muted">אספקה: {l.leadTime} מאישור הדמיה</div>}</td><td>{l.qty}</td><td>{formatILS(l.unitPrice)}</td><td>{formatILS(l.lineTotal)}</td></tr>))}</tbody>
        </table>
        <div className="sum-row"><span>לפני מע״מ</span><span>{formatILS(q.subtotal)}</span></div>
        <div className="sum-row"><span>מע״מ 18%</span><span>{formatILS(q.vat)}</span></div>
        <div className="sum-row total"><span>סה״כ</span><span>{formatILS(q.total)}</span></div>
        <ul className="perks" style={{ margin: "18px 0" }}>
          <li>אין חיוב עד אישור ההזמנה</li>
          <li>הדמיה עם הלוגו נשלחת לאישור לפני ייצור</li>
          <li>חשבונית מס לחברה</li>
        </ul>
        {!expired && <div className="no-print"><OrderFromQuote items={lines.map((l) => ({ productId: l.productId, slug: l.slug, name: l.name, qty: l.qty }))} /></div>}
        {expired && <p className="no-print">רוצים לחדש את ההצעה? <a href="/quote" style={{ textDecoration: "underline" }}>פנו אלינו</a>.</p>}
      </div>
    </div>
  );
}
