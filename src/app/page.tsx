import Link from "next/link";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import Trust from "@/components/Trust";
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
        <img className="hero-img" src="/images/hero.webp" alt="ידיים עם צמידי חרוזים, על רציף עץ מעל המים" width={2349} height={1568} fetchPriority="high" />
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <p className="kicker">תכשיטים לגבר · אבן, עץ, עור וחבל</p>
            <h1 id="hero-h">פשוט. טבעי. שלך.</h1>
            <p className="lead">כמה חרוזים על חוט, צמיד אחד שלא מורידים.</p>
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
          <div className="sec-head"><h2 id="feat-h">הנבחרים שלנו</h2><Link href="/shop" className="arrow-link">לכל התכשיטים</Link></div>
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
          <p className="kicker">החומרים</p>
          <h2 id="mat-h">חומרים שמרגישים אמיתיים</h2>
          <p>בלי ציפויים ובלי נצנצים. רק חומרים שהטבע כבר עיצב.</p>
          <dl className="mat-list">
            <div><dt>אבן לבה</dt><dd>שחורה, מט ונקבובית. נוצרה מאש, ונראית בדיוק ככה.</dd></div>
            <div><dt>עין הנמר</dt><dd>חום ודבש עם פסים שזזים באור. אין שני חרוזים זהים.</dd></div>
            <div><dt>עץ ועור</dt><dd>חמים וקלים. מקבלים גוון עמוק יותר ככל שעונדים אותם.</dd></div>
          </dl>
        </div>
      </section>

      <section className="split reverse" aria-labelledby="wear-h">
        <div className="split-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/wear.webp" alt="גבר בטישרט בהירה עם שרשרת דקה" loading="lazy" />
        </div>
        <div className="split-copy">
          <p className="kicker">איך עונדים</p>
          <h2 id="wear-h">אחד זה מספיק. שניים זה סגנון.</h2>
          <p>צמיד חרוזים לבד על פרק היד, או ליד שעון. שרשרת קצרה מתחת לחולצה פתוחה. לא צריך יותר מזה.</p>
          <p><Link className="arrow-link" href="/size-guide">מדריך מידות</Link></p>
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
