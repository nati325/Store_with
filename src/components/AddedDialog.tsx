"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ProductArt from "./ProductArt";
import { useCart } from "./CartProvider";
import { formatILS } from "@/lib/pricing";

/** אישור "נוסף לסל". dialog מודאלי: הפוקוס נשאר בפנים, Escape סוגר, והפוקוס חוזר לכפתור. */
export default function AddedDialog({ name, imageUrl, variant, amount, capped, onClose }: { name: string; imageUrl: string; variant: string; amount: number; capped: boolean; onClose: () => void }) {
  const { lines, count } = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  // כמה חסר למשלוח חינם, והחלק שמולא לפני ההוספה ואחריה. null כשאין משלוח חינם
  const [free, setFree] = useState<{ left: number; from: number; to: number } | null>(null);

  const [bundle, setBundle] = useState(""); // רמז למבצע, לפי החישוב בשרת
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => {
      d?.close(); back?.focus();
      // הבהוב קטן של המונה בסל, אחרי שהחלונית כבר לא מסתירה אותו
      if (matchMedia("(prefers-reduced-motion: no-preference)").matches)
        document.querySelectorAll(".cart-num").forEach((n) => n.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 300, easing: "ease-out" }));
    };
  }, []);
  useEffect(() => {
    if (!lines.length) return;
    Promise.all([
      fetch("/api/cart", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines }) }).then((r) => r.json()),
      fetch("/api/shipping").then((r) => r.json()),
    ]).then(([q, s]) => {
      if (typeof q.subtotal !== "number") return; // שגיאת שרת: לא טוענים שום דבר על משלוח
      // כל עוד חסר כסף החוט לא נראה מלא
      setBundle(q.oneShort ? "עוד צמיד אחד, והזול מהשלושה חינם" : q.applied === "bundle" ? "מבצע 3 במחיר 2 הופעל בסל" : "");
      const part = (sum: number) => Math.min(sum < s.freeOver ? 0.95 : 1, Math.max(0, sum / s.freeOver));
      setFree(s.freeOver > 0 ? { left: Math.max(0, s.freeOver - q.subtotal), from: part(q.subtotal - amount), to: part(q.subtotal) } : null);
    }).catch(() => {});
  }, [lines, amount]);

  // Tab נשאר בתוך החלונית
  function trap(e: React.KeyboardEvent) {
    if (e.key !== "Tab" || !ref.current) return;
    const items = ref.current.querySelectorAll<HTMLElement>("a, button");
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  return (
    <dialog ref={ref} className="added" aria-labelledby="added-h" onKeyDown={trap} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="added-box">
        <h2 id="added-h">{capped ? "הסל עודכן" : "נוסף לסל"}</h2>
        {capped && <p className="error">אפשר להזמין עד 20 מאותו פריט. בסל יש עכשיו 20.</p>}
        <div className="added-item"><ProductArt imageUrl={imageUrl} compact /><p>{name}{variant && ` · מידה ${variant}`}</p></div>
        <p className="muted ship-status" role="status">
          {count === 1 ? "פריט אחד" : `${count} פריטים`} בסל{free === null ? "" : free.left > 0 ? ` · עוד ${formatILS(free.left)} למשלוח חינם` : " · המשלוח חינם"}
          {free && <span className="ship-cord" aria-hidden="true" style={{ "--from": free.from, "--to": free.to } as React.CSSProperties}><i /></span>}
        </p>
        {bundle && <p className="bundle-hint" role="status">{bundle} {bundle.startsWith("עוד") && <Link href="/shop?c=bead-bracelets" className="ul">לצמידים</Link>}</p>}
        <Link href="/cart" className="btn block">לסל</Link>
        <button type="button" className="btn secondary block" onClick={onClose}>להמשיך לקנות</button>
      </div>
    </dialog>
  );
}
