import Link from "next/link";
import { db } from "@/lib/db";
import { formatILS } from "@/lib/pricing";
import { OCCASIONS, recommend, bundlePrice } from "@/lib/finder";
import ProductArt from "@/components/ProductArt";

export const dynamic = "force-dynamic";
export const metadata = { title: "מצאו מתנה ב-3 שאלות", description: "כמה עובדים, מה התקציב לעובד ומה האירוע, ומקבלים המלצות עם מחיר לעובד כולל מע״מ." };

export default async function Finder({ searchParams }: { searchParams: { count?: string; budget?: string; occasion?: string } }) {
  const count = Math.min(100000, Math.max(0, parseInt(searchParams.count ?? "", 10) || 0));
  const budgetShekel = Math.max(0, parseFloat(searchParams.budget ?? "") || 0);
  const occasion = searchParams.occasion && searchParams.occasion in OCCASIONS ? searchParams.occasion : "";
  const ready = count > 0 && budgetShekel > 0;

  let top: ReturnType<typeof recommend<any>> = [], more: typeof top = [];
  let bundles: { b: { slug: string; name: string; tier: string }; price: ReturnType<typeof bundlePrice> }[] = [];
  if (ready) {
    const products = await db.product.findMany({ where: { active: true }, include: { tiers: true } });
    const ranked = recommend(products, count, Math.round(budgetShekel * 100), occasion);
    const ok = ranked.filter((m) => m.fits && !m.belowMin);
    top = ok.slice(0, 3); more = ok.slice(3);
    const bs = await db.bundle.findMany({ where: { active: true }, include: { items: { include: { product: { include: { tiers: true } } } } } });
    bundles = bs.map((b) => ({ b, price: bundlePrice(b.items, count) })).filter((x) => x.price.perRecipientInclVat <= budgetShekel * 100 && !x.price.problems.length);
  }

  return (
    <div className="wrap finder">
      <h1>מצאו מתנה ב-3 שאלות</h1>
      <p className="muted">ממלאים, ומקבלים המלצות עם מחיר לעובד כולל מע״מ, לפי מחירי הכמות.</p>
      <form className="finder-form panel" method="get" action="/finder">
        <div className="row">
          <div><label htmlFor="count">1. כמה עובדים או מקבלים?</label><input id="count" name="count" type="number" inputMode="numeric" min={1} required defaultValue={count || ""} placeholder="למשל 80" /></div>
          <div><label htmlFor="budget">2. תקציב לעובד (₪, כולל מע״מ)</label><input id="budget" name="budget" type="number" inputMode="decimal" min={1} step="1" required defaultValue={budgetShekel || ""} placeholder="למשל 60" /></div>
        </div>
        <fieldset className="occasions">
          <legend>3. לאיזה אירוע?</legend>
          {Object.entries(OCCASIONS).map(([k, v]) => (
            <label key={k} className="occ"><input type="radio" name="occasion" value={k} defaultChecked={occasion === k} /> {v.label}</label>
          ))}
        </fieldset>
        <button className="btn">הצגת המלצות</button>
      </form>

      {ready && (
        <section aria-live="polite" className="finder-results">
          <h2>{top.length ? `ההמלצות שלנו ל-${count} מקבלים, עד ${formatILS(budgetShekel * 100)} לעובד` : "לא מצאנו מוצר שמתאים בדיוק"}</h2>
          {top.length === 0 && <p>נסו להגדיל מעט את התקציב או את הכמות, או <Link href={`/quote?product=${encodeURIComponent(`${count} מקבלים, ${budgetShekel} ₪ לעובד`)}`} className="ul">בקשו הצעה מותאמת</Link>.</p>}
          <div className="grid">
            {top.map((m, i) => (
              <Link key={m.p.id} href={`/products/${m.p.slug}?qty=${count}`} className={`pcard${i === 0 ? " best" : ""}`}>
                <div className="media">
                  <ProductArt slug={m.p.slug} category={m.p.category} imageUrl={m.p.imageUrl} />
                  {i === 0 && <span className="best-badge">ההתאמה הטובה ביותר</span>}
                </div>
                <div className="pbody">
                  <h3>{m.p.name}</h3>
                  <span className="price-pill">{formatILS(m.unitInclVat)} לעובד</span>
                  <span className="pmin">סה״כ {formatILS(m.unitInclVat * count)} כולל מע״מ</span>
                  {m.occasionMatch && <span className="pmin">מתאים ל{OCCASIONS[occasion]?.label}</span>}
                </div>
              </Link>
            ))}
          </div>
          {bundles.length > 0 && (
            <>
              <h2 style={{ marginTop: 40 }}>חבילות מוכנות בתקציב</h2>
              <ul className="bundle-list">
                {bundles.map(({ b, price }) => (
                  <li key={b.slug}><Link href={`/bundles/${b.slug}?recipients=${count}`}><b>{b.name}</b> · {formatILS(price.perRecipientInclVat)} לעובד · סה״כ {formatILS(price.totalInclVat)}</Link></li>
                ))}
              </ul>
            </>
          )}
          {more.length > 0 && (
            <>
              <h2 style={{ marginTop: 40 }}>עוד אפשרויות בתקציב</h2>
              <ul className="bundle-list">
                {more.map((m) => (<li key={m.p.id}><Link href={`/products/${m.p.slug}?qty=${count}`}>{m.p.name} · {formatILS(m.unitInclVat)} לעובד</Link></li>))}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}
