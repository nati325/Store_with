import StoneStory from "@/components/StoneStory";
import { formatILS } from "@/lib/pricing";
import { CUSTOM_ALT, HOME_DEFAULTS } from "@/lib/home";
import Link from "next/link";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import Trust from "@/components/Trust";
import { faq } from "@/lib/faq";
import { cardcomConfig } from "@/lib/cardcom";
import { CATEGORIES } from "@/lib/catalog";

const TILE: Record<string, string> = { necklaces: "/images/story/cat-necklaces.webp", "bead-bracelets": "/images/story/cat-beads.webp", "leather-rope": "/images/story/cat-leather.webp", "pendants-rings": "/images/products/steel-ring.webp" };

const MATS = [
  { key: "stone", name: "אבן", img: "lava", text: "לבה, עין הנמר ואוניקס. אין שתי אבנים זהות." },
  { key: "wood", name: "עץ", img: "wood", text: "קל וחם. הגוון מעמיק עם השימוש." },
  { key: "leather", name: "עור", img: "leather", text: "קלוע, עם סוגר פלדה מוברשת." },
  { key: "rope", name: "חבל", img: "rope", text: "חבל שעווה עם קשר שמתכוונן ליד." },
];

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, testimonials, content] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: [{ featured: "desc" }, { id: "asc" }] }),
    db.testimonial.findMany({ where: { approved: true }, orderBy: { id: "desc" }, take: 3 }),
    db.homeContent.findUnique({ where: { id: 1 }, select: { title: true, subtitle: true, alt: true, updatedAt: true } }),
  ]);
  const withImage = content ? await db.homeContent.count({ where: { id: 1, image: { not: null } } }) : 0;
  const title = content?.title || HOME_DEFAULTS.title;
  const stone = products.find((p) => p.slug === "tigereye-bracelet");
  // עין הנמר מקבל קטע משלו, ולכן לא חוזר ברשת
  const featured = products.filter((p) => p !== stone).slice(0, 4);
  const [gifts, promo] = await Promise.all([
    db.collection.findFirst({ where: { slug: "gift-for-dad", active: true } }),
    db.promoConfig.findUnique({ where: { id: 1 }, select: { giftWrap: true } }),
  ]);
  const questions = faq(!!cardcomConfig());
  const question = (f: { q: string; a: string }) => (<details className="faq" key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>);

  return (
    <>
      <section className={`hero${title.length > 30 ? " long" : ""}`} aria-labelledby="hero-h">
        <div className="hero-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {withImage
            ? <picture>
                {/* טלפון: גרסה מוקטנת של התמונה שהועלתה, כדי שתופיע מהר */}
                <source media="(max-width: 760px)" srcSet={`/api/home-image?v=${content!.updatedAt.getTime()}&s=phone`} />
                <img className="hero-img" src={`/api/home-image?v=${content!.updatedAt.getTime()}`} alt={content!.alt || CUSTOM_ALT} fetchPriority="high" />
              </picture>
            : <picture>
                {/* טלפון לאורך: חיתוך מרכזי צר, כדי לא להוריד את התמונה הרחבה */}
                <source media="(max-width: 480px)" srcSet="/images/hero-phone.webp" />
                <img className="hero-img" src="/images/hero.webp" alt={content?.alt || HOME_DEFAULTS.alt} width={1024} height={1536} fetchPriority="high" />
              </picture>}
        </div>
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <h1 id="hero-h">{title}</h1>
            <p className="lead">{content?.subtitle || HOME_DEFAULTS.subtitle}</p>
            <div className="hero-cta">
              <Link className="btn" href="/shop">לצפייה בתכשיטים</Link>
              <Link className="arrow-link" href="/size-guide">איך בוחרים מידה?</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="cats" aria-labelledby="cats-h">
        <h2 id="cats-h" className="sr-only">לפי סוג</h2>
        {CATEGORIES.map((c) => (
          <Link key={c.slug} href={`/shop?c=${c.slug}`} className="cat-tile">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={TILE[c.slug]} alt="" loading="lazy" width={800} height={800} />
            <span className="cat-text"><span className="cat-name">{c.name}</span><span className="cat-blurb">{c.blurb}</span></span>
          </Link>
        ))}
      </section>

      <section className="section" aria-labelledby="feat-h">
        <div className="wrap">
          <div className="sec-head"><h2 id="feat-h">אלה שעונדים כל יום</h2><Link href="/shop" className="arrow-link">לכל התכשיטים</Link></div>
          <div className="grid">{featured.map((p) => (<ProductCard key={p.id} p={p} />))}</div>
          
        </div>
      </section>

      {stone && (
        <StoneStory>
          <h2 id="story-h">{stone.name}</h2>
          <p>{stone.material}</p>
          <Link className="btn" href={`/products/${stone.slug}`}>לצפייה בצמיד · {formatILS(stone.price)}</Link>
          <p className="stone-note">תמונה להמחשה בלבד</p>
        </StoneStory>
      )}

      <section className="section mats" aria-labelledby="mat-h">
        <div className="wrap mats-grid">
          <div>
            <h2 id="mat-h">אבן, עץ, עור וחבל. מרגישים את זה ביד</h2>
            <p className="mats-lead">כל פריט נבחר לפי המגע, המשקל והאופן שבו הוא מתיישן עם השימוש.</p>
          </div>
          <ul>
            {MATS.map((m) => (
              <li key={m.name}>
                <Link href={`/shop?m=${m.key}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/story/${m.img}.webp`} alt="" loading="lazy" width={80} height={80} />
                  <span><b>{m.name}</b><span>{m.text}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {gifts && (
        <section className="gifts" aria-labelledby="gift-h">
          <div className="wrap">
            <h2 id="gift-h">{gifts.title}</h2>
            <p>{gifts.intro}{promo?.giftWrap && ". אריזת מתנה ללא תוספת"}</p>
            <Link className="btn secondary" href={`/collections/${gifts.slug}`}>לכל המתנות</Link>
          </div>
        </section>
      )}

      <div className="wrap trust-row"><Trust line /></div>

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
          <div>
            {questions.slice(0, 3).map(question)}
            {questions.length > 3 && <details className="faq-more"><summary>לכל השאלות</summary>{questions.slice(3).map(question)}</details>}
          </div>
        </div>
      </section>
    </>
  );
}
