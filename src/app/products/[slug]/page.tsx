import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatILS } from "@/lib/pricing";
import ProductGallery from "@/components/ProductGallery";
import AddToCart from "@/components/AddToCart";
import { estimateArrival, fmtDate, PROOF_DAYS } from "@/lib/delivery";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const p = await db.product.findUnique({ where: { slug: params.slug } });
  if (!p || !p.active) return {};
  return { title: p.name, description: p.description.slice(0, 160) || `${p.name} בכמויות, עם מחיר יורד לפי כמות` };
}

export default async function ProductPage({ params, searchParams }: { params: { slug: string }; searchParams: { qty?: string } }) {
  const p = await db.product.findUnique({ where: { slug: params.slug }, include: { tiers: { orderBy: { minQty: "asc" } } } });
  if (!p || !p.active) notFound();
  const lowest = Math.min(p.basePrice, ...p.tiers.map((t) => t.unitPrice));
  const arrival = p.leadTime ? estimateArrival(p.leadTime) : null;

  return (
    <div className="wrap">
      <div className="pdp">
        <div className="pdp-info">
          <div className="crumbs"><Link href="/">ראשי</Link><span>/</span><Link href={`/?category=${encodeURIComponent(p.category)}#catalog`}>{p.category}</Link><span>/</span><b>{p.name}</b></div>
          <h1 className="pdp-title">{p.name}</h1>
          <dl className="spec">
            <div><dt>מחיר ליחידה:</dt><dd><span className="price-pill">{lowest < p.basePrice ? `${formatILS(lowest)} - ${formatILS(p.basePrice)}` : formatILS(p.basePrice)}</span></dd></div>
            <div><dt>כמות מינימום להזמנה:</dt><dd>{p.minQty} יחידות</dd></div>
            {p.branding && <div><dt>שיטות מיתוג:</dt><dd>{p.branding}</dd></div>}
            {p.leadTime && <div><dt>זמן אספקה:</dt><dd>{p.leadTime} מאישור ההדמיה</dd></div>}
            {arrival && <div className="arrival"><dt>הזמנה היום מגיעה עד:</dt><dd><b>{fmtDate(arrival)}</b> <span className="fine-inline">(הערכה, כולל {PROOF_DAYS} ימי עסקים לאישור הדמיה)</span></dd></div>}
          </dl>
          <p className="fine">המחירים אינם כוללים מע״מ ומשלוח.</p>
          {p.tiers.length > 0 && <p className="notice"><b>שימו לב:</b> המחיר ליחידה יורד ככל שכמות ההזמנה עולה.</p>}
          <AddToCart
            productId={p.id}
            slug={p.slug}
            name={p.name}
            basePrice={p.basePrice}
            minQty={p.minQty}
            tiers={p.tiers.map((t) => ({ minQty: t.minQty, unitPrice: t.unitPrice }))}
            whatsapp={site.whatsapp}
            initialQty={parseInt(searchParams.qty ?? "", 10) || undefined}
          />
          <p className="pdp-links">
            צריכים כמות גדולה יותר או התאמה מיוחדת? <Link href={`/quote?product=${encodeURIComponent(p.name)}`}>בקשת הצעת מחיר</Link> · <Link href={`/quote?kind=sample&product=${encodeURIComponent(p.name)}`}>הזמנת דוגמית</Link>
          </p>
          {p.description && (
            <div className="pdp-desc">
              <h2>תיאור המוצר</h2>
              <p>{p.description}</p>
            </div>
          )}
        </div>
        <div className="pdp-media">
          <ProductGallery slug={p.slug} category={p.category} imageUrl={p.imageUrl} name={p.name} />
        </div>
      </div>
    </div>
  );
}
