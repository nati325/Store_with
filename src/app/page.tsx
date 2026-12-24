import Link from "next/link";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import ProductArt from "@/components/ProductArt";
import { FAQ } from "@/lib/faq";
import { CATEGORIES } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, testimonials, collections] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: [{ featured: "desc" }, { id: "asc" }] }),
    db.testimonial.findMany({ where: { approved: true }, orderBy: { id: "desc" }, take: 3 }),
    db.collection.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
  ]);
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const shown = featured.length ? featured : products.slice(0, 4);
  const catImg = (name: string) => products.find((p) => p.category === name && p.imageUrl)?.imageUrl ?? "";

  return (
    <>
      <section className="hero">
        <div className="hero-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero.webp" alt="שרשרת חבל עם חרוזי אבן וצמידי חרוזים, מונחים על פשתן לצד עלים" width={1600} height={900} fetchPriority="high" />
        </div>
        <div className="hero-text">
          <h1>פשוט. טבעי. שלך.</h1>
          <p className="lead">תכשיטים לגבר מאבן, עץ, עור וחבל. שרשרת עם כמה חרוזים, צמיד שלא מורידים. בלי נצנצים.</p>
          <div className="hero-cta">
            <Link className="btn" href="/shop">לכל התכשיטים</Link>
            <Link className="btn secondary" href="/shop?c=bead-bracelets">צמידי חרוזים</Link>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="cats-h">
        <div className="wrap">
          <h2 id="cats-h" className="center">לפי סוג</h2>
          <div className="cat-tiles">
            {CATEGORIES.map((c) => (
              <Link key={c.slug} href={`/shop?c=${c.slug}`} className="cat-tile">
                <ProductArt imageUrl={catImg(c.name)} compact />
                <span className="cat-name">{c.name}</span>
                <span className="cat-blurb">{c.blurb}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section featured" aria-labelledby="feat-h">
        <div className="wrap">
          <div className="row-between"><h2 id="feat-h">נבחרים</h2><Link href="/shop" className="more">לכל התכשיטים ←</Link></div>
          <div className="grid">{shown.map((p) => (<ProductCard key={p.id} p={p} />))}</div>
        </div>
      </section>

      <section className="story" aria-labelledby="story-h">
        <div className="wrap story-in">
          <h2 id="story-h">חומרים שמרגישים אמיתיים</h2>
          <div className="story-cols">
            <div><b>אבן</b><p>לבה שחורה, עין הנמר ואוניקס מט. כל חרוז קצת שונה מהשני, כי ככה זה בטבע.</p></div>
            <div><b>עץ</b><p>חרוזי עץ קלים וחמים, שמקבלים גוון עמוק יותר עם הזמן.</p></div>
            <div><b>עור וחבל</b><p>עור קלוע וחבל שעווה. נוח, שקט, ומתאים ליד שעובדת.</p></div>
          </div>
        </div>
      </section>

      {collections.length > 0 && (
        <section className="section" aria-label="קולקציות">
          <div className="wrap collections">
            {collections.map((c) => (<Link key={c.id} href={`/collections/${c.slug}`} className="collection-link"><b>{c.title}</b>{c.intro && <span>{c.intro}</span>}</Link>))}
          </div>
        </section>
      )}

      {testimonials.length > 0 && (
        <section className="section testimonials" aria-labelledby="t-h">
          <div className="wrap">
            <h2 id="t-h" className="center">מה אומרים מי שכבר עונדים</h2>
            <div className="t-grid">
              {testimonials.map((t) => (
                <figure key={t.id} className="t-card"><blockquote>{t.text}</blockquote><figcaption><b>{t.name}</b>{t.role && <span>{t.role}</span>}</figcaption></figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section" id="faq" aria-labelledby="faq-h">
        <div className="wrap narrow">
          <h2 id="faq-h">שאלות נפוצות</h2>
          {FAQ.map((f) => (<details className="faq" key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>))}
        </div>
      </section>
    </>
  );
}
