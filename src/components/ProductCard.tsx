import Link from "next/link";
import { formatILS } from "@/lib/pricing";
import ProductArt from "./ProductArt";
import CardBuy from "./CardBuy";

type P = { id: number; slug: string; name: string; imageUrl: string; price: number; compareAtPrice: number; inStock: boolean; sizes: string; material?: string };

export default function ProductCard({ p }: { p: P }) {
  const sale = p.compareAtPrice > p.price;
  return (
    <div className="pcard">
      <Link href={`/products/${p.slug}`} className="pcard-link">
        <div className="media">
          <ProductArt imageUrl={p.imageUrl} alt="" />
          {!p.inStock && <span className="tag">אזל</span>}
          {p.inStock && sale && <span className="tag sale">מבצע</span>}
        </div>
        <h3 className="pname">{p.name}</h3>
        {p.material && <span className="pmat">{p.material}</span>}
        <span className="pprice">
          <b>{formatILS(p.price)}</b>
          {sale && <s aria-label={`במקום ${formatILS(p.compareAtPrice)}`}>{formatILS(p.compareAtPrice)}</s>}
        </span>
      </Link>
      <CardBuy p={{ id: p.id, slug: p.slug, name: p.name, imageUrl: p.imageUrl, inStock: p.inStock, hasSizes: !!p.sizes.trim() }} />
    </div>
  );
}
