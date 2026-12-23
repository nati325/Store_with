"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";
import { bundlePrice } from "@/lib/finder";
import { formatILS } from "@/lib/pricing";

type Item = { perRecipient: number; product: { id: number; slug: string; name: string; category: string; basePrice: number; minQty: number; tiers: { minQty: number; unitPrice: number }[] } };

export default function BundleBuy({ items, initial }: { items: Item[]; initial: number }) {
  const [n, setN] = useState(initial);
  const { add } = useCart();
  const router = useRouter();
  const valid = Number.isInteger(n) && n > 0 && n <= 100000;
  const price = valid ? bundlePrice(items, n) : null;
  return (
    <div className="panel bundle-buy">
      <label htmlFor="recipients">כמה מקבלים?</label>
      <input id="recipients" type="number" inputMode="numeric" min={1} value={n || ""} onChange={(e) => setN(parseInt(e.target.value, 10) || 0)} />
      {price && (
        <div className="total-box" aria-live="polite">
          <span className="per-emp"><b>{formatILS(price.perRecipientInclVat)}</b> למקבל, כולל מע״מ</span>
          <span className="big">{formatILS(price.totalInclVat)}</span>
          <span className="muted">סה״כ ל-{n} מקבלים כולל מע״מ</span>
        </div>
      )}
      {price && price.problems.length > 0 && <p className="error" role="alert">בכמות הזו לא מגיעים למינימום של: {price.problems.join(", ")}</p>}
      <button className="btn block" disabled={!price || price.problems.length > 0} onClick={() => { items.forEach((it) => add({ productId: it.product.id, slug: it.product.slug, name: it.product.name, qty: it.perRecipient * n })); router.push("/cart"); }}>
        הוספת החבילה לעגלה
      </button>
    </div>
  );
}
