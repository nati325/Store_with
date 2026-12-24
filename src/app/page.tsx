import Link from "next/link";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import ProductArt from "@/components/ProductArt";
import { FAQ } from "@/lib/faq";
import { CATEGORIES } from "@/lib/catalog";

export const dynamic = "force-dynamic";

/** תמונות האווירה. מוחלפות בצילומים אמיתיים כשיהיו. */
const PHOTO = {
  hero: "/images/hero.webp",
  materials: "/images/materials.webp",
  wear: "/images/wear.webp",
};

export default async function Home() {
  const [products, testimonials] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: [{ featured: "desc" }, { id: "asc" }] }),
    db.testimonial.findMany({ where: { approved: true }, orderBy: { id: "desc" }, take: 3 }),
  ]);
  const row = products.slice(0, 8);
  const catImg = (name: string) => products.find((p) => p.category === name && p.imageUrl)?.imageUrl ?? "";

  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <div className="hero-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PHOTO.hero} alt="" width={1600} height={1200} fetchPriority="high" />
        </div>
        <div className="hero-copy">
          <p className="kicker">תכשיטים לגבר · אבן, עץ, עור וחבל</p>
          <h1 id="hero-h">פשוט. טבעי. שלך.</h1>
          <p>כמה חרוזים על חוט, צמיד אחד שלא מורידים. תכשיטים שקטים מחומרים אמיתיים, שמתאימים לטישרט, לעבודה ולסוף שבוע.</p>
          <Link className="arrow-link" href="/shop">לכל התכשיטים</Link>
        </div>
      </section>

      <section className="rail-sec" aria-labelledby="feat-h">
        <div className="rail-intro">
          <h2 id="feat-h">הנבחרים שלנו</h2>
          <p>הצמידים והשרשראות שהכי קשה להוריד. כל חרוז קצת שונה מהשני, כי ככה זה בטבע.</p>
          <Link className="arrow-link" href="/shop">לכל התכשיטים</Link>
        </div>
        <div className="rail" role="region" aria-label="תכשיטים נבחרים, גלילה אופקית" tabIndex={0}>
          {row.map((p) => (<ProductCard key={p.id} p={p} />))}
        </div>
      </section>

      <section className="split" aria-labelledby="mat-h">
        <div className="split-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PHOTO.materials} alt="" loading="lazy" />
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

      <section className="quote-band" aria-label="הגישה שלנו">
        <p>תכשיט לגבר, בלי להתאמץ.<br />משהו קטן ואמיתי, שנהיה חלק ממך.</p>
      </section>

      <section className="section" aria-labelledby="cats-h">
        <div className="wrap">
          <div className="sec-head"><h2 id="cats-h">לפי סוג</h2></div>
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

      <section className="split reverse" aria-labelledby="wear-h">
        <div className="split-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PHOTO.wear} alt="" loading="lazy" />
        </div>
        <div className="split-copy">
          <p className="kicker">איך עונדים</p>
          <h2 id="wear-h">אחד זה מספיק. שניים זה סגנון.</h2>
          <p>צמיד חרוזים לבד על פרק היד, או ליד שעון. שרשרת קצרה מתחת לחולצה פתוחה. לא צריך יותר מזה.</p>
          <Link className="arrow-link" href="/size-guide">מדריך מידות</Link>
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
        <div className="wrap narrow">
          <div className="sec-head"><h2 id="faq-h">שאלות נפוצות</h2></div>
          {FAQ.map((f) => (<details className="faq" key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>))}
        </div>
      </section>
    </>
  );
}
