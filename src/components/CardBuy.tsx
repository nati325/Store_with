"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";

type P = { id: number; slug: string; name: string; imageUrl: string; inStock: boolean; hasSizes: boolean };

/** "הוספה לסל" בכרטיס מוצר. במוצר עם מידות עוברים לעמוד המוצר לבחירת מידה. */
export default function CardBuy({ p }: { p: P }) {
  const { add } = useCart();
  const router = useRouter();
  const [done, setDone] = useState(false);
  if (!p.inStock) return <span className="card-btn disabled" aria-disabled="true">אזל מהמלאי</span>;
  return (
    <button type="button" className="card-btn" aria-label={p.hasSizes ? `בחירת מידה והוספה לסל: ${p.name}` : `הוספה לסל: ${p.name}`}
      onClick={() => {
        if (p.hasSizes) { router.push(`/products/${p.slug}#size-group`); return; }
        add({ productId: p.id, slug: p.slug, name: p.name, variant: "", qty: 1, imageUrl: p.imageUrl }); setDone(true); setTimeout(() => setDone(false), 1600);
      }}>
      <span aria-live="polite">{done ? "נוסף לסל ✓" : "הוספה לסל"}</span>
    </button>
  );
}
