import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatILS, shippingPolicy } from "@/lib/pricing";
import ProductGallery from "@/components/ProductGallery";
import AddToCart from "@/components/AddToCart";
import ProductCard from "@/components/ProductCard";
import { estimateArrival, fmtDate, shippingDays } from "@/lib/delivery";
import { site } from "@/lib/site";
import { parseSizes } from "@/lib/sizes";
import { categorySlug } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const p = await db.product.findUnique({ where: { slug: params.slug } });
  if (!p || !p.active) return {};
  return { title: p.name, description: (p.description || `${p.name} מ${p.material}`).slice(0, 160), openGraph: p.imageUrl ? { images: [p.imageUrl] } : undefined };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await db.product.findUnique({ where: { slug: params.slug } });
  if (!p || !p.active) notFound();
  const related = (await db.product.findMany({ where: { active: true, category: p.category, NOT: { id: p.id } }, take: 4 }));
  const arrival = estimateArrival();
  const ship = shippingPolicy();
  const sale = p.compareAtPrice > p.price;
  return (
    <div className="wrap">
      <div className="crumbs"><Link href="/">ראשי</Link><span aria-hidden="true">/</span><Link href={`/shop?c=${categorySlug(p.category)}`}>{p.category}</Link><span aria-hidden="true">/</span><span aria-current="page">{p.name}</span></div>
      <div className="pdp">
        <div className="pdp-media"><ProductGallery imageUrl={p.imageUrl} name={p.name} /></div>
        <div className="pdp-info">
          <h1 className="pdp-title">{p.name}</h1>
          <p className="pdp-price">
            {sale && <s aria-label={`במקום ${formatILS(p.compareAtPrice)}`}>{formatILS(p.compareAtPrice)}</s>}
            <b>{formatILS(p.price)}</b> <span className="muted">כולל מע״מ</span>
          </p>
          {p.description && <p className="pdp-desc">{p.description}</p>}
          <AddToCart productId={p.id} slug={p.slug} name={p.name} imageUrl={p.imageUrl} price={p.price} sizes={parseSizes(p.sizes)} sizeKind={p.sizeKind} inStock={p.inStock} whatsapp={site.whatsapp} />
          <ul className="perks">
            {arrival && <li>הזמנה היום מגיעה עד <b>{fmtDate(arrival)}</b> (הערכה, {shippingDays()} ימי עסקים)</li>}
            {ship.freeOver > 0 && <li>משלוח חינם בהזמנה מעל {formatILS(ship.freeOver)}</li>}
            <li>תשלום מאובטח, ואפשר להחליף מידה</li>
          </ul>
          <dl className="spec">
            {p.material && <div><dt>חומרים</dt><dd>{p.material}</dd></div>}
            {p.care && <div><dt>טיפול</dt><dd>{p.care}</dd></div>}
          </dl>
        </div>
      </div>
      {related.length > 0 && (
        <section className="section" aria-labelledby="rel-h">
          <h2 id="rel-h">עוד ב{p.category}</h2>
          <div className="grid">{related.map((r) => (<ProductCard key={r.id} p={r} />))}</div>
        </section>
      )}
    </div>
  );
}
