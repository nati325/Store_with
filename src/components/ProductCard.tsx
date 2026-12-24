import Link from "next/link";
import { formatILS } from "@/lib/pricing";
import ProductArt from "./ProductArt";

type P = { slug: string; name: string; imageUrl: string; price: number; compareAtPrice: number; material: string; inStock: boolean };

export default function ProductCard({ p }: { p: P }) {
  const sale = p.compareAtPrice > p.price;
  return (
    <Link href={`/products/${p.slug}`} className="pcard">
      <div className="media">
        <ProductArt imageUrl={p.imageUrl} />
        {!p.inStock && <span className="tag">אזל מהמלאי</span>}
        {p.inStock && sale && <span className="tag sale">מבצע</span>}
      </div>
      <div className="pbody">
        <h3>{p.name}</h3>
        {p.material && <span className="pmat">{p.material}</span>}
        <span className="pprice">
          {sale && <s aria-label={`במקום ${formatILS(p.compareAtPrice)}`}>{formatILS(p.compareAtPrice)}</s>}
          <b>{formatILS(p.price)}</b>
        </span>
      </div>
    </Link>
  );
}
