"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";
import { formatILS, unitPriceFor, Tier, VAT_RATE } from "@/lib/pricing";

export default function AddToCart(props: { productId: number; slug: string; name: string; basePrice: number; minQty: number; tiers: Tier[]; whatsapp?: string; initialQty?: number }) {
  const [qty, setQty] = useState(props.initialQty && props.initialQty >= props.minQty && props.initialQty <= 100000 ? props.initialQty : props.tiers.length ? Math.max(props.minQty, props.tiers[0].minQty) : props.minQty);
  const { add } = useCart();
  const router = useRouter();
  const valid = Number.isInteger(qty) && qty >= props.minQty;
  const unit = unitPriceFor(props.basePrice, props.tiers, qty);
  const sorted = [...props.tiers].sort((a, b) => a.minQty - b.minQty);
  const rows = [{ minQty: props.minQty, unitPrice: props.basePrice }, ...sorted];
  const activeMin = valid ? rows.reduce((m, r) => (qty >= r.minQty && r.minQty >= m ? r.minQty : m), 0) : -1;
  const quick = Array.from(new Set([props.minQty, ...sorted.map((t) => t.minQty)]));
  const savePct = valid && unit < props.basePrice ? Math.round((1 - unit / props.basePrice) * 100) : 0;
  const withVat = (a: number) => Math.round(a * (1 + VAT_RATE));
  const saved = valid ? (props.basePrice - unit) * qty : 0;
  const nextTier = sorted.find((t) => t.minQty > qty);
  const waText = `שלום, יש לי שאלה על "${props.name}" בכמות של ${qty || props.minQty} יחידות.`;

  // פס קנייה קבוע בתחתית המסך בטלפון, כל עוד כפתור ההוספה הראשי עוד לא נראה
  const btnRef = useRef<HTMLButtonElement>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const el = btnRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top > 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const addAndGo = () => { add({ productId: props.productId, slug: props.slug, name: props.name, qty }); router.push("/cart"); };

  return (
    <div className="buy">
      <div className="panel">
        <h2 className="buy-h">מחירי כמות</h2>
        <p className="muted" style={{ marginBottom: 6 }}>מחיר ליחידה, ללא מע״מ</p>
        <table className="tiers" aria-label="מחירי כמות">
          <tbody>
            {rows.map((r) => (
              <tr key={r.minQty} className={r.minQty === activeMin ? "on" : ""}>
                <td>{r.minQty}+ יחידות</td>
                <td>{formatILS(r.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <label htmlFor="qty" style={{ marginTop: 0 }}>כמות (מינימום {props.minQty})</label>
        <div className="qty">
          <button type="button" aria-label="הפחת" onClick={() => setQty(Math.max(props.minQty, qty - 10))}>−</button>
          <input id="qty" type="number" inputMode="numeric" min={props.minQty} value={qty || ""} onChange={(e) => setQty(parseInt(e.target.value, 10) || 0)} />
          <button type="button" aria-label="הוסף" onClick={() => setQty(qty + 10)}>+</button>
        </div>
        <div className="quick">
          {quick.map((q) => (<button key={q} type="button" className={q === qty ? "on" : ""} onClick={() => setQty(q)}>{q}</button>))}
        </div>
        {valid ? (
          <div className="total-box" aria-live="polite">
            <span className="per-emp"><b>{formatILS(withVat(unit))}</b> לעובד, כולל מע״מ</span>
            <span className="big">{formatILS(withVat(unit * qty))}</span>
            <span className="muted">סה״כ ל-{qty} יחידות כולל מע״מ · {formatILS(unit * qty)} לפני מע״מ</span>
            {saved > 0 && <span className="saved">חוסכים {formatILS(saved)} ({savePct}%) לעומת מחיר הבסיס</span>}
            {nextTier && <span className="next-tier">מ-{nextTier.minQty} יחידות: {formatILS(withVat(nextTier.unitPrice))} לעובד</span>}
          </div>
        ) : (
          <p className="error" style={{ margin: "16px 0" }}>הכמות המינימלית היא {props.minQty}</p>
        )}
        <button ref={btnRef} className="btn block" disabled={!valid} onClick={addAndGo}>
          הוספה לעגלה
        </button>
        {props.whatsapp && (
          <a className="btn secondary block wa-ask" href={`https://wa.me/${props.whatsapp}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer">שאלה על המוצר בוואטסאפ</a>
        )}
        <ul className="perks" style={{ marginTop: 16 }}>
          <li>ללא חיוב באתר, תשלום אחרי אישור</li>
          <li>אפשר לציין התאמה ללוגו בהערות</li>
        </ul>
      </div>
      <div className={`buybar${showBar ? " show" : ""}`} aria-hidden={!showBar}>
        <button type="button" className="buybar-info" onClick={() => document.getElementById("qty")?.scrollIntoView({ behavior: "smooth", block: "center" })} tabIndex={showBar ? 0 : -1}>
          <b>{valid ? formatILS(withVat(unit)) : "—"} <small>לעובד</small></b>
          <span>{qty || 0} יח׳ · כולל מע״מ · שינוי כמות</span>
        </button>
        <button type="button" className="btn" disabled={!valid} onClick={addAndGo} tabIndex={showBar ? 0 : -1}>הוספה לעגלה</button>
      </div>
    </div>
  );
}
