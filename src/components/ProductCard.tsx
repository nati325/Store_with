import Link from "next/link";
import { formatILS } from "@/lib/pricing";
import ProductArt from "./ProductArt";

type P = { id: number; slug: string; name: string; category: string; imageUrl: string; basePrice: number; minQty: number; tiers: { id: number; minQty: number; unitPrice: number }[] };

export default function ProductCard({ p }: { p: P }) {
  const lowest = Math.min(p.basePrice, ...p.tiers.map((t) => t.unitPrice));
  return (
    <Link href={`/products/${p.slug}`} className="pcard">
      <div className="media">
        <ProductArt slug={p.slug} category={p.category} imageUrl={p.imageUrl} />
      </div>
      <div className="pbody">
        <h3>{p.name}</h3>
        <span className="price-pill">{lowest < p.basePrice ? `${formatILS(lowest)} - ${formatILS(p.basePrice)}` : formatILS(p.basePrice)}</span>
        <span className="pmin">מינימום {p.minQty} יח׳</span>
      </div>
    </Link>
  );
}
