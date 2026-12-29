import { BUNDLE_NAME, inBundle, isBracelet } from "@/lib/bundle";
import { isAvailable, soldSizes } from "@/lib/stock";
import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatILS, shippingPolicy } from "@/lib/pricing";
import ProductGallery from "@/components/ProductGallery";
import Bracelet3D from "@/components/Bracelet3D";
import { beadKind } from "@/lib/bead3d";
import AddToCart from "@/components/AddToCart";
import ProductCard from "@/components/ProductCard";
import { estimateArrival, fmtDate, shippingDays } from "@/lib/delivery";
import { site } from "@/lib/site";
import { parseSizes } from "@/lib/sizes";
import { categorySlug } from "@/lib/catalog";
import { productFaq } from "@/lib/faq";
import { specRow } from "@/lib/spec";
import { cardcomConfig } from "@/lib/cardcom";
import Trust from "@/components/Trust";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const p = await db.product.findUnique({ where: { slug: params.slug } });
  if (!p || !p.active) return { title: "הדף לא נמצא" };
  return { title: p.name, description: (p.description || `${p.name} מ${p.material}`).slice(0, 160), openGraph: p.imageUrl ? { images: [p.imageUrl] } : undefined };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await db.product.findUnique({ where: { slug: params.slug }, include: { images: { select: { id: true }, orderBy: { id: "asc" } } } });
  if (!p || !p.active) notFound();
  const bundleOn = (await db.promoConfig.findUnique({ where: { id: 1 }, select: { bundle: true } }))?.bundle;
  const related = (await db.product.findMany({ where: { active: true, category: p.category, NOT: { id: p.id } }, take: 4 }));
  const arrival = estimateArrival();
  const ship = shippingPolicy();
  const sale = p.compareAtPrice > p.price;
  const inStock = isAvailable(p);
  const kind3d = beadKind(p.imageUrl);
  return (
    <div className="wrap">
      <div className="crumbs"><Link href="/">ראשי</Link><span aria-hidden="true">/</span><Link href={`/shop?c=${categorySlug(p.category)}`}>{p.category}</Link><span aria-hidden="true">/</span><span aria-current="page">{p.name}</span></div>
      <div className="pdp">
        <div className="pdp-media"><div className="pdp-stage"><ProductGallery key={p.id} imageUrl={p.imageUrl} name={p.name} extra={p.images.map((i) => `/api/img/${i.id}`)}>{kind3d && <Bracelet3D key={p.id} kind={kind3d} />}</ProductGallery></div></div>
        <div className="pdp-info">
          <h1 className="pdp-title">{p.name}</h1>
          <p className="pdp-price">
            {sale && <s aria-label={`במקום ${formatILS(p.compareAtPrice)}`}>{formatILS(p.compareAtPrice)}</s>}
            <b>{formatILS(p.price)}</b> <span className="muted">כולל מע״מ</span>
          </p>
          {!inStock && <p className="stock">אזל מהמלאי</p>}
          {bundleOn && inStock && inBundle(p) && <p className="free-note">{BUNDLE_NAME}: הזול מהשלושה חינם (לא כולל פריטים במבצע)</p>}
          {bundleOn && isBracelet(p) && !inBundle(p) && <p className="muted small">פריט במבצע: לא נכלל ב-3 במחיר 2</p>}
          <AddToCart productId={p.id} slug={p.slug} name={p.name} imageUrl={p.imageUrl} price={p.price} sizes={parseSizes(p.sizes)} sizeKind={p.sizeKind} inStock={inStock} soldOut={soldSizes(p)} whatsapp={site.whatsapp} spec={specRow(p)} />
          {p.description && <p className="pdp-desc">{p.description}</p>}
          {arrival && inStock && <p className="arrival">הזמנה היום צפויה להגיע עד <b>{fmtDate(arrival)}</b> ({shippingDays()} ימי עסקים, הערכה)</p>}
          <Trust compact />
          <div className="acc">
            {p.material && <details open><summary>חומרים</summary><p>{p.material}.{/אבן|עץ|עור|קוקוס|עין הנמר|אוניקס/.test(p.material) && " חומרים טבעיים משתנים מעט בגוון ובדוגמה, ולכן כל פריט שונה קצת."}</p></details>}
            {p.care && <details><summary>טיפול</summary><p>{p.care}</p></details>}
            <details><summary>משלוח והחזרות</summary>
              <p>{ship.freeOver > 0 ? `משלוח ${formatILS(ship.fee)}, וחינם בהזמנה מעל ${formatILS(ship.freeOver)}. ` : `משלוח ${formatILS(ship.fee)}. `}ביטול עסקה עד 14 יום מקבלת המוצר, לפי <Link href="/terms" className="ul">התקנון</Link>.</p>
            </details>
            {productFaq(p.sizeKind, !!cardcomConfig()).map((f) => (<details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>))}
          </div>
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
