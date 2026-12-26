import Link from "next/link";
import { formatILS } from "@/lib/pricing";
import { cardSrcSet, detailImage } from "@/lib/images";
import ProductArt from "./ProductArt";
import CardBuy from "./CardBuy";

type P = { id: number; slug: string; name: string; imageUrl: string; price: number; compareAtPrice: number; inStock: boolean; sizes: string; material?: string };

const SIZES = "(max-width: 960px) 46vw, 340px";

export default function ProductCard({ p }: { p: P }) {
  const sale = p.compareAtPrice > p.price;
  const alt = detailImage(p.imageUrl);
  return (
    <div className="pcard">
      <div className="media">
        <Link href={`/products/${p.slug}`} tabIndex={-1} aria-hidden="true">
          <ProductArt imageUrl={p.imageUrl} alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {alt && <img className="art-alt" src={alt} srcSet={cardSrcSet(alt)} sizes={SIZES} alt="" loading="lazy" />}
        </Link>
        {!p.inStock && <span className="tag">אזל</span>}
        {p.inStock && sale && <span className="tag sale">מבצע</span>}
      </div>
      <Link href={`/products/${p.slug}`} className="pcard-link">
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
