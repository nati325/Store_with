"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { formatILS } from "@/lib/pricing";

/** אישור "נוסף לסל". dialog מודאלי: הפוקוס נשאר בפנים, Escape סוגר, והפוקוס חוזר לכפתור. */
export default function AddedDialog({ name, variant, capped, onClose }: { name: string; variant: string; capped: boolean; onClose: () => void }) {
  const { lines, count } = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  const [toFree, setToFree] = useState<number | null>(null);

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => { d?.close(); back?.focus(); };
  }, []);
  useEffect(() => {
    if (!lines.length) return;
    Promise.all([
      fetch("/api/cart", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines }) }).then((r) => r.json()),
      fetch("/api/shipping").then((r) => r.json()),
    ]).then(([q, s]) => setToFree(s.freeOver > 0 ? Math.max(0, s.freeOver - q.subtotal) : null)).catch(() => {});
  }, [lines]);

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
        <p>{name}{variant && ` · מידה ${variant}`}</p>
        <p className="muted" role="status">
          {count === 1 ? "פריט אחד" : `${count} פריטים`} בסל{toFree === null ? "" : toFree > 0 ? ` · עוד ${formatILS(toFree)} למשלוח חינם` : " · המשלוח חינם"}
        </p>
        <Link href="/cart" className="btn block">לסל</Link>
        <button type="button" className="btn secondary block" onClick={onClose}>להמשיך לקנות</button>
      </div>
    </dialog>
  );
}
