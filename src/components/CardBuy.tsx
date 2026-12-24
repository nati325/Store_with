"use client";
import { useState } from "react";
import Link from "next/link";
import { useCart } from "./CartProvider";

type P = { id: number; slug: string; name: string; imageUrl: string; inStock: boolean; hasSizes: boolean };

/** כפתור "הוספה לסל" בכרטיס מוצר. מוצר עם מידות מוביל לבחירת מידה. */
export default function CardBuy({ p }: { p: P }) {
  const { add } = useCart();
  const [done, setDone] = useState(false);
  if (!p.inStock) return <span className="card-btn disabled" aria-disabled="true">אזל מהמלאי</span>;
  if (p.hasSizes) return <Link className="card-btn" href={`/products/${p.slug}`} aria-label={`בחירת מידה: ${p.name}`}>בחירת מידה</Link>;
  return (
    <button type="button" className="card-btn" aria-label={`הוספה לסל: ${p.name}`} onClick={() => { add({ productId: p.id, slug: p.slug, name: p.name, variant: "", qty: 1, imageUrl: p.imageUrl }); setDone(true); setTimeout(() => setDone(false), 1600); }}>
      <span aria-live="polite">{done ? "נוסף לסל ✓" : "הוספה לסל"}</span>
    </button>
  );
}
