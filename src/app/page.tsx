import Link from "next/link";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import ProductArt from "@/components/ProductArt";
import Collage from "@/components/Collage";
import { FAQ } from "@/lib/faq";
import { CATEGORIES } from "@/lib/catalog";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, testimonials] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: [{ featured: "desc" }, { id: "asc" }] }),
    db.testimonial.findMany({ where: { approved: true }, orderBy: { id: "desc" }, take: 3 }),
  ]);
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const shown = featured.length ? featured : products.slice(0, 4);
  const catImg = (name: string) => products.find((p) => p.category === name && p.imageUrl)?.imageUrl ?? "";

  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-img" src="/images/hero.webp" alt="שרשרת חבל עם חרוזי אבן וצמידי חרוזים ועור על משטח אבן כהה" width={1800} height={1125} fetchPriority="high" />
        <div className="hero-text">
          <p className="eyebrow">אבן · עץ · עור · חבל</p>
          <h1 id="hero-h">פשוט. טבעי. שלך.</h1>
          <p className="lead">תכשיטים לגבר מחומרים טבעיים. שרשרת עם כמה חרוזים, צמיד שלא מורידים.</p>
          <Link className="btn light" href="/shop">לכל התכשיטים</Link>
        </div>
      </section>

      <section className="section" aria-labelledby="cats-h">
        <div className="wrap">
          <h2 id="cats-h" className="sec-title">לפי סוג</h2>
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

      <section className="section tint" aria-labelledby="feat-h">
        <div className="wrap">
          <h2 id="feat-h" className="sec-title">נבחרים</h2>
          <div className="grid">{shown.map((p) => (<ProductCard key={p.id} p={p} />))}</div>
          <p className="center" style={{ marginTop: 36 }}><Link className="btn" href="/shop">לכל התכשיטים</Link></p>
        </div>
      </section>

      <section className="section" aria-labelledby="story-h">
        <div className="wrap overlap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="overlap-img" src="/images/story-lava.webp" alt="צמיד אבן לבה על משטח אבן כהה" loading="lazy" />
          <div className="overlap-card">
            <p className="eyebrow">{site.name} · תכשיטים לגבר</p>
            <h2 id="story-h">חומרים שמרגישים אמיתיים</h2>
            <p>אבן לבה, עין הנמר, עץ, עור וחבל. בחרנו חומרים שנראים כמו שהם, ולא מנסים להיות משהו אחר. כל חרוז קצת שונה מהשני, וכל צמיד מקבל אופי משלו עם הזמן.</p>
            <Link href="/about" className="ul">הסיפור שלנו ←</Link>
          </div>
        </div>
      </section>

      <section className="section manifesto" aria-labelledby="man-h">
        <div className="wrap narrow">
          <p className="eyebrow">פשטות · חומר · אופי</p>
          <h2 id="man-h">תכשיט לגבר, בלי להתאמץ.</h2>
          <ul className="bullets">
            <li>חומרים טבעיים: אבן, עץ, עור וחבל, בגימור מט ושקט.</li>
            <li>עיצוב פשוט שמתאים לטישרט, לעבודה ולסוף שבוע.</li>
            <li>משהו שעונדים כל יום, ושנהיה חלק ממך.</li>
          </ul>
        </div>
        <div className="wrap"><Collage /></div>
      </section>

      {testimonials.length > 0 && (
        <section className="section" aria-labelledby="t-h">
          <div className="wrap">
            <h2 id="t-h" className="sec-title">מה אומרים מי שכבר עונדים</h2>
            <div className="t-grid">
              {testimonials.map((t) => (<figure key={t.id} className="t-card"><blockquote>{t.text}</blockquote><figcaption><b>{t.name}</b>{t.role && <span>{t.role}</span>}</figcaption></figure>))}
            </div>
          </div>
        </section>
      )}

      <section className="section" id="faq" aria-labelledby="faq-h">
        <div className="wrap narrow">
          <h2 id="faq-h" className="sec-title">שאלות נפוצות</h2>
          {FAQ.map((f) => (<details className="faq" key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>))}
        </div>
      </section>
    </>
  );
}
