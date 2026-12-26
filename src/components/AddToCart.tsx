"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";
import { formatILS } from "@/lib/pricing";
import { SIZE_KINDS } from "@/lib/sizes";
import { WRIST_KEY, braceletFor } from "@/lib/wrist";

type Props = { productId: number; slug: string; name: string; imageUrl: string; price: number; sizes: string[]; sizeKind: string; inStock: boolean; whatsapp?: string };

export default function AddToCart(p: Props) {
  const [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : "");
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState("");
  const { add } = useCart();
  const router = useRouter();
  const kind = SIZE_KINDS[p.sizeKind];

  const [fit, setFit] = useState("");
  useEffect(() => {
    const cm = Number(localStorage.getItem(WRIST_KEY));
    if (cm && p.sizeKind === "bracelet") setFit(braceletFor(cm).size);
  }, [p.sizeKind]);

  const btnRef = useRef<HTMLButtonElement>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const el = btnRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function addToCart() {
    if (p.sizes.length && !size) { setErr(`נא לבחור ${kind?.label ?? "מידה"}`); document.getElementById("size-group")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    add({ productId: p.productId, slug: p.slug, name: p.name, variant: size, qty, imageUrl: p.imageUrl });
    router.push("/cart");
  }

  return (
    <div className="buy">
      {p.sizes.length > 0 && (
        <fieldset id="size-group" className="sizes" aria-describedby={err ? "size-err" : "size-hint"}>
          <legend>{kind?.label ?? "מידה"}{kind?.unit ? ` (${kind.unit})` : ""}</legend>
          <div className="size-opts">
            {p.sizes.map((s) => (
              <label key={s} className="size-opt">
                <input type="radio" name="size" value={s} checked={size === s} onChange={() => { setSize(s); setErr(""); }} />
                <span>{s}</span>
              </label>
            ))}
          </div>
          {fit && p.sizes.includes(fit) && <p className="hint fit-hint">לפי המדידה שלכם: מידה {fit}</p>}
          {err ? <p id="size-err" className="error" role="alert">{err}</p> : <p id="size-hint" className="hint">{kind?.hint} · <Link href="/size-guide">מדריך מידות</Link></p>}
        </fieldset>
      )}
      <div className="qty-row">
        <label htmlFor="qty">כמות</label>
        <div className="qty">
          <button type="button" aria-label="הפחתה" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
          <input id="qty" type="number" inputMode="numeric" min={1} max={20} value={qty} onChange={(e) => setQty(Math.min(20, Math.max(1, parseInt(e.target.value, 10) || 1)))} />
          <button type="button" aria-label="הוספה" onClick={() => setQty(Math.min(20, qty + 1))}>+</button>
        </div>
      </div>
      <button ref={btnRef} className="btn block" disabled={!p.inStock} onClick={addToCart}>
        {p.inStock ? `הוספה לסל ב-${formatILS(p.price * qty)}` : "אזל מהמלאי"}
      </button>
      {p.whatsapp && (
        <a className="btn secondary block" href={`https://wa.me/${p.whatsapp}?text=${encodeURIComponent(`שלום, יש לי שאלה על "${p.name}"${size ? ` במידה ${size}` : ""}.`)}`} target="_blank" rel="noopener noreferrer">שאלה בוואטסאפ</a>
      )}
      <div className={`buybar${showBar ? " show" : ""}`} aria-hidden={!showBar}>
        <div className="buybar-info"><b>{formatILS(p.price)}</b><span>{p.name}</span></div>
        <button type="button" className="btn" disabled={!p.inStock} onClick={addToCart} tabIndex={showBar ? 0 : -1}>{p.inStock ? "הוספה לסל" : "אזל"}</button>
      </div>
    </div>
  );
}
