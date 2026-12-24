import Link from "next/link";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import ProductArt from "@/components/ProductArt";
import { FAQ } from "@/lib/faq";
import { CATEGORIES } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const MATERIALS = [
  { slug: "lava-bracelet", name: "אבן לבה", text: "שחורה, מט ונקבובית. אבן שנוצרה מאש, ונראית בדיוק ככה." },
  { slug: "tigereye-bracelet", name: "עין הנמר", text: "חום ודבש עם פסים שזזים באור. אין שני חרוזים זהים." },
  { slug: "wood-bracelet", name: "עץ טבעי", text: "קל וחם. מקבל גוון עמוק יותר ככל שעונדים אותו." },
];

export default async function Home() {
  const [products, testimonials] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: [{ featured: "desc" }, { id: "asc" }] }),
    db.testimonial.findMany({ where: { approved: true }, orderBy: { id: "desc" }, take: 3 }),
  ]);
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const shown = featured.length ? featured : products.slice(0, 4);
  const img = (slug: string) => products.find((p) => p.slug === slug)?.imageUrl ?? "";
  const catImg = (name: string) => products.find((p) => p.category === name && p.imageUrl)?.imageUrl ?? "";

  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <div className="hero-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero.webp" alt="שרשרת חבל שחורה עם שלושה חרוזי אבן לבה" width={1200} height={1200} fetchPriority="high" />
        </div>
        <div className="hero-copy">
          <p className="kicker" lang="en" dir="ltr">STONE · WOOD · LEATHER</p>
          <h1 id="hero-h">פשוט.<br />טבעי.<br />שלך.</h1>
          <p className="lead">תכשיטים לגבר מאבן, עץ, עור וחבל. שרשרת עם כמה חרוזים, צמיד שלא מורידים.</p>
          <div className="hero-cta">
            <Link className="btn light" href="/shop">לכל התכשיטים</Link>
            <Link className="link-light" href="/shop?c=necklaces">שרשראות ←</Link>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="cats-h">
        <div className="wrap">
          <div className="sec-head"><h2 id="cats-h">לפי סוג</h2></div>
          <div className="cat-tiles">
            {CATEGORIES.map((c) => (
              <Link key={c.slug} href={`/shop?c=${c.slug}`} className="cat-tile">
                <ProductArt imageUrl={catImg(c.name)} compact />
                <span className="cat-name">{c.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="feat-h">
        <div className="wrap">
          <div className="sec-head"><h2 id="feat-h">נבחרים</h2><Link href="/shop" className="more">לכל התכשיטים</Link></div>
          <div className="grid">{shown.map((p) => (<ProductCard key={p.id} p={p} />))}</div>
        </div>
      </section>

      <section className="dark-band" aria-labelledby="mat-h">
        <div className="wrap">
          <div className="band-head">
            <p className="kicker" lang="en" dir="ltr">THE MATERIALS</p>
            <h2 id="mat-h">חומרים שמרגישים אמיתיים</h2>
            <p>בלי ציפויים, בלי נצנצים. אבן, עץ, עור וחבל, כמו שהם.</p>
          </div>
          <div className="materials">
            {MATERIALS.map((m) => (
              <Link key={m.slug} href={`/products/${m.slug}`} className="material">
                <ProductArt imageUrl={img(m.slug)} compact />
                <h3>{m.name}</h3>
                <p>{m.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section manifesto" aria-labelledby="man-h">
        <div className="wrap narrow center">
          <h2 id="man-h">תכשיט לגבר, בלי להתאמץ.</h2>
          <p className="lead-dark">משהו קטן ואמיתי, שמתאים לטישרט, לעבודה ולסוף שבוע. שעונדים כל יום, ושנהיה חלק ממך.</p>
          <Link className="btn" href="/about">הסיפור שלנו</Link>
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
