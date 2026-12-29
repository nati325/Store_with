"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AddedDialog from "./AddedDialog";
import { useCart } from "./CartProvider";
import { formatILS } from "@/lib/pricing";
import { SIZE_KINDS } from "@/lib/sizes";
import { WRIST_KEY, BRACELET_SIZES, braceletFor } from "@/lib/wrist";

type Props = { productId: number; slug: string; name: string; imageUrl: string; price: number; sizes: string[]; sizeKind: string; inStock: boolean; whatsapp?: string; spec?: string; soldOut?: string[] };

export default function AddToCart(p: Props) {
  const gone = (s: string) => !!p.soldOut?.includes(s);
  const [size, setSize] = useState(p.sizes.length === 1 && !gone(p.sizes[0]) ? p.sizes[0] : "");
  const [qtyText, setQtyText] = useState("1");
  const qty = Math.min(20, Math.max(1, parseInt(qtyText, 10) || 1));
  const setQty = (n: number) => setQtyText(String(n));
  const [added, setAdded] = useState<{ capped: boolean; amount: number } | null>(null);
  const [err, setErr] = useState("");
  const { add, lines } = useCart();
  const kind = SIZE_KINDS[p.sizeKind];
  const lengthOf = (s: string) => (p.sizeKind === "bracelet" ? BRACELET_SIZES.find((b) => b.size === s)?.length : undefined);

  const [fit, setFit] = useState("");
  useEffect(() => {
    const cm = Number(localStorage.getItem(WRIST_KEY));
    if (cm && p.sizeKind === "bracelet") setFit(braceletFor(cm)?.size ?? "");
  }, [p.sizeKind]);

  const btnRef = useRef<HTMLButtonElement>(null);
  const [showBar, setShowBar] = useState(false);
  // הפס הצף מופיע רק אחרי שהכפתור הראשי נגלל אל מעל למסך
  useEffect(() => {
    const check = () => { const el = btnRef.current; if (el) setShowBar(el.getBoundingClientRect().bottom < 0); };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { window.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, []);

  function addToCart() {
    if (p.sizes.length && !size) { setErr(`נא לבחור ${kind?.label ?? "מידה"}`); document.getElementById("size-group")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    add({ productId: p.productId, slug: p.slug, name: p.name, variant: size, qty, imageUrl: p.imageUrl });
    const inCart = lines.find((l) => l.productId === p.productId && l.variant === size)?.qty ?? 0;
    setQty(qty); setAdded({ capped: inCart + qty > 20, amount: p.price * Math.max(0, Math.min(qty, 20 - inCart)) });
  }

  return (
    <div className="buy">
      {p.sizes.length > 0 && (
        <fieldset id="size-group" className="sizes" aria-describedby={err ? "size-err" : "size-hint"}>
          <legend>{kind?.label ?? "מידה"}{kind?.unit ? ` (${kind.unit})` : ""}</legend>
          <div className="size-opts">
            {p.sizes.map((s) => (
              <label key={s} className={`size-opt${gone(s) ? " gone" : ""}`}>
                <input type="radio" name="size" value={s} checked={size === s} onChange={() => { setSize(s); setErr(""); }} disabled={gone(s)} />
                <span>{s}{lengthOf(s) && <small>{lengthOf(s)} ס״מ</small>}{gone(s) && <small>אזל</small>}</span>
              </label>
            ))}
          </div>
          {fit && p.sizes.includes(fit) && <p className="hint fit-hint">לפי המדידה שלכם: מידה {fit}{gone(fit) && ", שכרגע אזלה"}</p>}
          {err ? <p id="size-err" className="error" role="alert">{err}</p> : <p id="size-hint" className="hint">{kind?.hint} · <Link href="/size-guide">מדריך מידות</Link></p>}
          <p className="hint">לא בטוחים במידה? <Link href="/contact">כתבו לנו</Link> ונחליף</p>
        </fieldset>
      )}
      {p.spec && <p className="hint spec-row">{p.spec}</p>}
      <div className="qty-row">
        <label htmlFor="qty">כמות</label>
        <div className="qty">
          <button type="button" aria-label="הפחתה" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
          <input id="qty" type="number" inputMode="numeric" min={1} max={20} value={qtyText} onChange={(e) => setQtyText(e.target.value.replace(/\D/g, "").slice(0, 2))} onBlur={() => setQty(qty)} />
          <button type="button" aria-label="הוספה" onClick={() => setQty(Math.min(20, qty + 1))}>+</button>
        </div>
      </div>
      <button ref={btnRef} className="btn block" disabled={!p.inStock} onClick={addToCart}>
        {p.inStock ? `הוספה לסל ב-${formatILS(p.price * qty)}` : "אזל מהמלאי"}
      </button>
      {p.whatsapp && (
        <a className="btn secondary block" href={`https://wa.me/${p.whatsapp}?text=${encodeURIComponent(`שלום, יש לי שאלה על "${p.name}"${size ? ` במידה ${size}` : ""}.`)}`} target="_blank" rel="noopener noreferrer">שאלה בוואטסאפ</a>
      )}
      {added && <AddedDialog name={p.name} variant={size} capped={added.capped} amount={added.amount} onClose={() => setAdded(null)} />}
      <div className={`buybar${showBar ? " show" : ""}`} aria-hidden={!showBar}>
        <div className="buybar-info"><b>{formatILS(p.price)}</b><span>{p.name}</span></div>
        <button type="button" className="btn" disabled={!p.inStock} onClick={addToCart} tabIndex={showBar ? 0 : -1}>{p.inStock ? "הוספה לסל" : "אזל"}</button>
      </div>
    </div>
  );
}
