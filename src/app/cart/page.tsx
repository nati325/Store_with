"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCart, lineKey } from "@/components/CartProvider";
import ProductArt from "@/components/ProductArt";
import { formatILS } from "@/lib/pricing";

type Quote = { lines: { productId: number; variant: string; name: string; qty: number; unitPrice: number; lineTotal: number; error?: string }[]; subtotal: number; shipping: number; total: number; ok: boolean; discount?: number; percent?: number; couponError?: string; applied?: string; oneShort?: boolean; saleSkipped?: boolean };
const REQ_KEY = "shoresh-request";
/** אותו טופס ואותו סל = אותו מזהה, כך ששליחה חוזרת לא יוצרת הזמנה נוספת. */
function requestIdFor(sig: string): string {
  try { const s = JSON.parse(sessionStorage.getItem(REQ_KEY) || "null"); if (s?.sig === sig) return s.id; } catch {}
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  try { sessionStorage.setItem(REQ_KEY, JSON.stringify({ sig, id })); } catch {}
  return id;
}

type Policy = { fee: number; freeOver: number; arrival?: string | null; card?: boolean; gift?: boolean };

export default function CartPage() {
  const { lines, ready, setQty, remove } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [err, setErr] = useState(""); const [errField, setErrField] = useState("");
  const [busy, setBusy] = useState(false);
  const [policy, setPolicy] = useState<Policy | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [gift, setGift] = useState(false);
  const [coupon, setCoupon] = useState(""); // מה שמוקלד
  const [applied, setApplied] = useState(""); // מה שנבדק מול השרת
  const [quoted, setQuoted] = useState(""); // הקוד שלפיו חושב הסיכום שמוצג
  useEffect(() => { const t = setTimeout(() => setApplied(coupon.trim()), 600); return () => clearTimeout(t); }, [coupon]);
  useEffect(() => { try { const c = localStorage.getItem("shoresh-coupon") || ""; setCoupon(c); setApplied(c); } catch {} }, []);

  useEffect(() => {
    if (!lines.length) { setQuote(null); return; }
    const t = setTimeout(() => {
      fetch("/api/cart", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines, coupon: applied }) }).then((r) => r.json()).then((j) => { setQuote(j); setQuoted(applied); }).catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [lines, applied]);
  useEffect(() => { fetch("/api/shipping").then((r) => r.json()).then(setPolicy).catch(() => {}); }, []);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("shoresh-contact") || "{}"); const f = formRef.current;
      if (f) for (const [k, v] of Object.entries(saved)) { const el = f.elements.namedItem(k) as HTMLInputElement | null; if (el && !el.value && typeof v === "string") el.value = v; }
    } catch {}
  }, [lines.length]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setErrField(""); setBusy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    const failed = (msg: string, field = "") => { setBusy(false); setErr(msg); setErrField(field); if (field) (field === "coupon" ? document.getElementById("coupon") : (formRef.current?.elements.namedItem(field) as HTMLElement | null))?.focus(); };
    let res: Response, j: { redirect?: string; error?: string; field?: string };
    try {
      res = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, coupon: coupon.trim(), lines, requestId: requestIdFor(JSON.stringify([data, coupon.trim(), lines])) }) });
      j = await res.json().catch(() => ({}));
    } catch { return failed("אין חיבור לאינטרנט. הפרטים נשמרו כאן, נסו לשלוח שוב."); }
    if (!res.ok || !j.redirect) return failed(j.error ?? "שגיאה בשליחה. נסו שוב.", j.field);
    try { sessionStorage.removeItem(REQ_KEY); if (coupon.trim()) localStorage.removeItem("shoresh-coupon"); } catch {}
    try { const keep: Record<string, string> = {}; for (const k of ["customerName", "email", "phone", "address", "city"]) keep[k] = String(data[k] ?? ""); localStorage.setItem("shoresh-contact", JSON.stringify(keep)); } catch {}
    window.location.href = j.redirect;
  }

  // עד שהסל נטען שומרים על גובה מסך, כדי שהתוכן והתחתית לא יקפצו
  if (!ready) return (<div className="wrap cart" style={{ minHeight: "100vh" }}><h1>הסל</h1></div>);
  if (!lines.length) {
    return (<div className="wrap empty"><h1>הסל ריק</h1><p className="muted">עוד לא בחרתם תכשיט.</p><Link className="btn" href="/shop">לחנות</Link></div>);
  }
  const toFree = policy && policy.freeOver > 0 && quote ? Math.max(0, policy.freeOver - quote.subtotal) : 0;
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label htmlFor={name}>{label}</label><input id={name} name={name} aria-invalid={errField === name || undefined} aria-describedby={errField === name ? "form-err" : undefined} {...props} /></div>
  );
  return (
    <div className="wrap cart">
      <h1>הסל</h1>
      <div className="cart-grid">
        <div>
          <ul className="lines" aria-label="פריטים בסל">
            {lines.map((l) => {
              const k = lineKey(l); const q = quote?.lines.find((x) => x.productId === l.productId && x.variant === l.variant);
              return (
                <li className="line" key={k}>
                  <Link href={`/products/${l.slug}`} className="line-img" tabIndex={-1} aria-hidden="true"><ProductArt imageUrl={l.imageUrl} compact /></Link>
                  <div className="line-main">
                    <div className="line-top"><Link href={`/products/${l.slug}`}><b>{l.name}</b></Link><b>{q ? formatILS(q.lineTotal) : "…"}</b></div>
                    {l.variant && <span className="muted">מידה: {l.variant}</span>}
                    {q?.error && <span className="error" role="alert">{q.error}</span>}
                    <div className="line-ctl">
                      <div className="qty small" role="group" aria-label={`כמות של ${l.name}`}>
                        <button type="button" aria-label="הפחתה" onClick={() => setQty(k, Math.max(1, l.qty - 1))}>−</button>
                        <span aria-live="polite">{l.qty}</span>
                        <button type="button" aria-label="הוספה" onClick={() => setQty(k, Math.min(20, l.qty + 1))}>+</button>
                      </div>
                      <button type="button" className="linkbtn" onClick={() => remove(k)}>הסרה</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <p><Link href="/shop" className="ul">להמשך קנייה</Link></p>
          <form id="checkout" ref={formRef} onSubmit={submit} className="panel checkout" noValidate={false}>
            <h2>פרטי משלוח</h2>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
            <div className="row">
              {field("customerName", "שם מלא *", { autoComplete: "name", required: true })}
              {field("phone", "טלפון *", { type: "tel", autoComplete: "tel", required: true, inputMode: "tel" })}
            </div>
            {field("email", "אימייל (לאישור ולמעקב) *", { type: "email", autoComplete: "email", required: true })}
            <div className="row">
              {field("address", "רחוב ומספר *", { autoComplete: "street-address", required: true })}
              {field("city", "עיר *", { autoComplete: "address-level2", required: true })}
            </div>
            <label htmlFor="notes">הערות למשלוח (קומה, קוד כניסה)</label><textarea id="notes" name="notes" rows={2} />
            {policy?.gift && (
              <>
                <label className="check-row"><input type="checkbox" name="gift" checked={gift} onChange={(e) => setGift(e.target.checked)} /> <span>זו מתנה: לארוז כמתנה, ללא תוספת. תעודת המשלוח תהיה בלי מחירים.</span></label>
                {gift && (<><label htmlFor="giftNote">ברכה לצרף (לא חובה, עד 200 תווים)</label><textarea id="giftNote" name="giftNote" rows={2} maxLength={200} /></>)}
              </>
            )}
          </form>
        </div>
        <aside className="panel summary" aria-labelledby="sum-h">
          <h2 id="sum-h">סיכום</h2>
          {quote?.oneShort && <p className="free-note">הוסיפו עוד צמיד אחד, והזול מהשלושה חינם</p>}
          {quote?.saleSkipped && <p className="muted small">צמידים שכבר במבצע לא נכללים ב-3 במחיר 2.</p>}
          {toFree > 0 && <p className="free-note">עוד {formatILS(toFree)} למשלוח חינם</p>}
          <div className="sum-row"><span>מוצרים</span><span>{quote ? formatILS(quote.subtotal) : "…"}</span></div>
          {!!quote?.discount && <div className="sum-row"><span>{quote.applied === "bundle" ? "3 במחיר 2 על צמידים" : `הנחה ${quote.percent}%`}</span><span>{formatILS(-quote.discount)}</span></div>}
          <div className="sum-row"><span>משלוח</span><span>{quote ? (quote.shipping ? formatILS(quote.shipping) : "חינם") : "…"}</span></div>
          <div className="sum-row total"><span>לתשלום</span><span>{quote ? formatILS(quote.total) : "…"}</span></div>
          <p className="muted small">המחירים כוללים מע״מ.</p>
          <div className="coupon">
            <label htmlFor="coupon">קוד הנחה</label>
            <div>
              <input id="coupon" dir="ltr" autoComplete="off" autoCapitalize="characters" maxLength={20} value={coupon} onChange={(e) => setCoupon(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") setApplied(coupon.trim()); }} aria-invalid={errField === "coupon" || !!quote?.couponError || undefined} aria-describedby="coupon-msg" />
              <button type="button" className="btn secondary small" onClick={() => setApplied(coupon.trim())}>הפעלה</button>
            </div>
            <p id="coupon-msg" role="status" className={quote?.couponError ? "error" : "muted small"}>{quote?.couponError ?? (!quote?.percent ? "" : quote.applied === "bundle" ? "אין כפל מבצעים: הופעלה ההנחה הגדולה מבין השתיים." : "הקוד הופעל. הוא תקף עם האימייל שאיתו נרשמתם.")}</p>
          </div>
          {policy?.arrival && <p className="arrival">צפוי להגיע עד <b>{policy.arrival}</b> (הערכה)</p>}
          {err && <p id="form-err" className="error" role="alert">{err}</p>}
          <button className="btn block" form="checkout" disabled={busy || !quote?.ok || quoted !== coupon.trim()}>{busy ? (policy?.card ? "מעבירים לתשלום…" : "שולחים…") : policy?.card ? "לתשלום מאובטח" : "שליחת הזמנה"}</button>
          {policy && <p className="muted small" style={{ marginTop: 10 }}>{policy.card ? "התשלום בדף מאובטח של חברת הסליקה. פרטי הכרטיס לא עוברים דרכנו." : "לא משלמים עכשיו. אחרי שליחת ההזמנה נחזור אליכם לתיאום התשלום."}</p>}
          <p className="muted small">הפרטים משמשים לטיפול בהזמנה ולמשלוח. <Link href="/privacy" className="ul">מדיניות הפרטיות</Link></p>
          <ul className="sum-trust">
            <li>ביטול עסקה עד 14 יום, לפי <Link href="/terms" className="ul">התקנון</Link></li>
            <li>המידה לא התאימה? <Link href="/contact" className="ul">כתבו לנו</Link></li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
