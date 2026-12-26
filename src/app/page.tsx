import Link from "next/link";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import Trust from "@/components/Trust";
import WristFinder from "@/components/WristFinder";
import { formatILS } from "@/lib/pricing";
import { FAQ } from "@/lib/faq";
import { CATEGORIES } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, testimonials] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: [{ featured: "desc" }, { id: "asc" }] }),
    db.testimonial.findMany({ where: { approved: true }, orderBy: { id: "desc" }, take: 3 }),
  ]);

  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-img" src="/images/hero.webp" srcSet="/images/hero-1400.webp 1400w, /images/hero.webp 2349w" sizes="(max-width: 700px) 700px, 100vw" alt="ידיים עם צמידי חרוזים, על רציף עץ מעל המים" width={2349} height={1568} fetchPriority="high" />
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <h1 id="hero-h">אבן, עץ ועור על היד</h1>
            <p className="lead">צמידים ושרשראות לגבר, מ-{formatILS(Math.min(...products.map((p) => p.price)))}.</p>
            <div className="hero-cta">
              <Link className="btn light" href="/shop">לכל התכשיטים</Link>
              <Link className="btn ghost" href="/shop?c=bead-bracelets">צמידי חרוזים</Link>
            </div>
          </div>
        </div>
      </section>

      <div className="trust-band"><div className="wrap"><Trust /></div></div>

      <section className="section" aria-labelledby="feat-h">
        <div className="wrap">
          <div className="sec-head"><h2 id="feat-h">להתחיל מכאן</h2><Link href="/shop" className="arrow-link">לכל התכשיטים</Link></div>
          <div className="grid">{products.slice(0, 4).map((p) => (<ProductCard key={p.id} p={p} />))}</div>
        </div>
      </section>

      <section className="cats" aria-labelledby="cats-h">
        <h2 id="cats-h" className="sr-only">לפי סוג</h2>
        {CATEGORIES.map((c) => (
          <Link key={c.slug} href={`/shop?c=${c.slug}`} className="cat-tile">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/mood/${c.slug}.webp`} alt="" loading="lazy" width={1000} height={1250} />
            <span className="cat-text"><span className="cat-name">{c.name}</span><span className="cat-blurb">{c.blurb}</span></span>
          </Link>
        ))}
      </section>

      <section className="split" aria-labelledby="mat-h">
        <div className="split-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/materials.webp" alt="" loading="lazy" />
        </div>
        <div className="split-copy">
          <h2 id="mat-h">ממה זה עשוי</h2>
          <p>בלי ציפויים ובלי נצנצים. רק חומרים שהטבע כבר עיצב.</p>
          <dl className="mat-list">
            <div><dt>אבן לבה</dt><dd>שחורה, מט ונקבובית. נוצרה מאש, ונראית בדיוק ככה.</dd></div>
            <div><dt>עין הנמר</dt><dd>חום ודבש עם פסים שזזים באור. אין שני חרוזים זהים.</dd></div>
            <div><dt>עץ ועור</dt><dd>חמים וקלים. מקבלים גוון עמוק יותר ככל שעונדים אותם.</dd></div>
          </dl>
        </div>
      </section>

      <section className="finder-sec" aria-labelledby="fit-h">
        <div className="wrap">
          <h2 id="fit-h">איזה צמיד יישב לכם טוב?</h2>
          <p className="finder-how">כורכים חוט סביב פרק היד, מודדים אותו בסרגל, ומזיזים את הסמן.</p>
          <WristFinder />
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="section" aria-labelledby="t-h">
          <div className="wrap">
            <div className="sec-head"><h2 id="t-h">מה אומרים מי שכבר עונדים</h2></div>
            <div className="t-grid">
              {testimonials.map((t) => (<figure key={t.id} className="t-card"><blockquote>{t.text}</blockquote><figcaption><b>{t.name}</b>{t.role && <span>{t.role}</span>}</figcaption></figure>))}
            </div>
          </div>
        </section>
      )}

      <section className="section faq-sec" id="faq" aria-labelledby="faq-h">
        <div className="wrap faq-grid">
          <div>
            <h2 id="faq-h">שאלות נפוצות</h2>
            <p className="muted">לא מצאתם תשובה?</p>
            <Link className="arrow-link" href="/contact">כתבו לנו</Link>
          </div>
          <div>{FAQ.map((f) => (<details className="faq" key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>))}</div>
        </div>
      </section>
    </>
  );
}
