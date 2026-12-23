import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import ProductArt from "@/components/ProductArt";
import BundleBuy from "@/components/BundleBuy";
import { TIERS } from "@/lib/bundles";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const b = await db.bundle.findUnique({ where: { slug: params.slug } });
  return b && b.active ? { title: b.name, description: b.description.slice(0, 160) } : {};
}

export default async function BundlePage({ params, searchParams }: { params: { slug: string }; searchParams: { recipients?: string } }) {
  const b = await db.bundle.findUnique({ where: { slug: params.slug }, include: { items: { include: { product: { include: { tiers: true } } } } } });
  if (!b || !b.active || !b.items.length) notFound();
  const initial = Math.max(1, parseInt(searchParams.recipients ?? "", 10) || 50);
  return (
    <div className="wrap">
      <div className="pdp">
        <div className="pdp-info">
          <div className="crumbs"><Link href="/">ראשי</Link><span>/</span><Link href="/#bundles">חבילות</Link><span>/</span><b>{b.name}</b></div>
          <p className="tier-label">{TIERS[b.tier] ?? ""}</p>
          <h1 className="pdp-title">{b.name}</h1>
          {b.description && <p>{b.description}</p>}
          <h2 className="buy-h">מה בחבילה (לכל מקבל)</h2>
          <ul className="bundle-items">
            {b.items.map((it) => (
              <li key={it.id}><Link href={`/products/${it.product.slug}`}>{it.product.name}</Link>{it.perRecipient > 1 && ` × ${it.perRecipient}`}</li>
            ))}
          </ul>
          <BundleBuy initial={initial} items={b.items.map((it) => ({ perRecipient: it.perRecipient, product: { id: it.product.id, slug: it.product.slug, name: it.product.name, category: it.product.category, basePrice: it.product.basePrice, minQty: it.product.minQty, tiers: it.product.tiers.map((t) => ({ minQty: t.minQty, unitPrice: t.unitPrice })) } }))} />
          <p className="fine">כל פריט ממותג בנפרד, והדמיה נשלחת לאישור לפני ייצור. אפשר לשנות כמויות בעגלה.</p>
        </div>
        <div className="pdp-media bundle-media">
          {b.items.map((it) => (<ProductArt key={it.id} slug={it.product.slug} category={it.product.category} imageUrl={it.product.imageUrl} alt={it.product.name} />))}
        </div>
      </div>
    </div>
  );
}
