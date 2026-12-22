import Link from "next/link";
import { db } from "@/lib/db";
import { formatILS } from "@/lib/pricing";
import ProductCard from "@/components/ProductCard";
import ProductArt from "@/components/ProductArt";
import { FAQ } from "@/lib/faq";

export const dynamic = "force-dynamic";

const DEMO = [
  { q: "20+", p: 24 }, { q: "50+", p: 20 }, { q: "100+", p: 17 }, { q: "300+", p: 14.5 },
];

export default async function Home({ searchParams }: { searchParams: { category?: string; q?: string; sort?: string; budget?: string; focus?: string } }) {
  const all = await db.product.findMany({ where: { active: true }, include: { tiers: true }, orderBy: { id: "asc" } });
  const categories = Array.from(new Set(all.map((p) => p.category).filter(Boolean)));
  const q = (searchParams.q ?? "").trim().toLowerCase();
  const lowestOf = (p: (typeof all)[number]) => Math.min(p.basePrice, ...p.tiers.map((t) => t.unitPrice));
  const budget = Math.round(parseFloat(searchParams.budget ?? "") * 100);
  const campaigns = await db.campaign.findMany({ where: { active: true }, orderBy: { id: "asc" } });
  let products = all.filter((p) => (!searchParams.category || p.category === searchParams.category) && (!(budget > 0) || lowestOf(p) <= budget) && (!q || (p.name + " " + p.description + " " + p.category).toLowerCase().includes(q)));
  if (searchParams.sort === "price-asc") products = [...products].sort((a, b) => lowestOf(a) - lowestOf(b));
  else if (searchParams.sort === "price-desc") products = [...products].sort((a, b) => lowestOf(b) - lowestOf(a));
  else if (searchParams.sort === "new") products = [...products].sort((a, b) => b.id - a.id);

  const catThumbs = categories.map((c) => ({ c, p: all.find((x) => x.category === c)! }));
  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <div className="hero-text">
            <h1>מתנות לעובדים ומוצרי מותג, במחירי כמות</h1>
            <p className="lead">מוצרים ממותגים ומארזים לחברות, לוועדים ולאירועים. המחיר ליחידה יורד ככל שמזמינים יותר, והדמיה עם הלוגו שלכם נשלחת לאישור לפני ייצור.</p>
            <div className="hero-cta">
              <Link className="btn" href="#catalog">לקטלוג המוצרים »</Link>
              <Link className="btn secondary" href="/quote">בקשת הצעת מחיר</Link>
            </div>
          </div>
          <aside className="ladder" aria-label="דוגמה למחירי כמות">
            <div className="ladder-head"><b>דוגמה: ספל ממותג</b><span>מחיר ליחידה</span></div>
            <table className="ladder-table">
              <tbody>
                {DEMO.map((d) => (<tr key={d.q}><td>{d.q} יח׳</td><td>₪{d.p.toFixed(2)}</td></tr>))}
              </tbody>
            </table>
            <p className="ladder-foot">עד 40% פחות ליחידה בהזמנה גדולה</p>
          </aside>
        </div>
      </section>

      {catThumbs.length > 0 && (
        <nav className="cat-strip" aria-label="קטגוריות">
          <div className="wrap cat-row">
            {catThumbs.map(({ c, p }) => (
              <Link key={c} href={`/?category=${encodeURIComponent(c)}#catalog`} className="cat-item" aria-current={searchParams.category === c}>
                <span className="cat-thumb"><ProductArt slug={p.slug} category={p.category} imageUrl={p.imageUrl} compact /></span>
                <span>{c}</span>
              </Link>
            ))}
          </div>
        </nav>
      )}

      <section className="intro">
        <div className="wrap">
          <h2>מתנות ומוצרי מותג לעסקים</h2>
          <p>מחפשים מתנה לעובדים לחג, מוצרים ממותגים לכנס או מארזים ללקוחות? בוחרים מוצר, מזינים כמות ורואים מיד את המחיר ליחידה. אפשר להעלות לוגו להדפסה, לקבל הדמיה לאישור ולשלוח לכמה כתובות.</p>
        </div>
      </section>

      <section className="usp">
        <div className="wrap usp-row">
          <div><b>מחיר יורד עם הכמות</b><span>מדרגות מחיר שקופות בכל מוצר</span></div>
          <div><b>הדמיה לפני ייצור</b><span>רואים את הלוגו על המוצר ומאשרים</span></div>
          <div><b>חשבונית לחברה</b><span>תשלום מאובטח אחרי אישור ההזמנה</span></div>
        </div>
      </section>

      <section className="section" id="catalog">
        <div className="wrap">
          <div className="section-head">
            <h2>{searchParams.category || "כל המוצרים"}</h2>
            {(searchParams.category || searchParams.q || searchParams.budget) && <p><Link href="/#catalog" className="reset-link">× ניקוי הסינון והצגת כל המוצרים</Link></p>}
            <p className="muted">המחירים ליחידה, ללא מע״מ ולפי כמות. כמות מינימום מצוינת בכל מוצר.</p>
          </div>
          <form className="toolbar" action="/" method="get">
            {searchParams.category && <input type="hidden" name="category" value={searchParams.category} />}
            <input type="search" name="q" id="search" defaultValue={searchParams.q ?? ""} placeholder="חיפוש מוצר…" aria-label="חיפוש מוצר" autoFocus={searchParams.focus === "search"} />
            <select name="sort" defaultValue={searchParams.sort ?? ""} aria-label="מיון">
              <option value="">מיון: ברירת מחדל</option>
              <option value="price-asc">מחיר: מהנמוך לגבוה</option>
              <option value="price-desc">מחיר: מהגבוה לנמוך</option>
              <option value="new">הכי חדש</option>
            </select>
            <input type="number" name="budget" min="1" step="1" defaultValue={searchParams.budget ?? ""} placeholder="תקציב ליחידה (₪)" aria-label="תקציב מקסימלי ליחידה בשקלים" style={{ flex: "0 1 190px", width: "auto" }} />
            <button className="btn secondary">חיפוש</button>
          </form>
          <div className="chips" aria-label="תקציבים נפוצים">
            {[20, 50, 100].map((b) => (<Link key={b} className="chip" href={`/?budget=${b}#catalog`} aria-current={searchParams.budget === String(b)}>עד {b} ₪ ליחידה</Link>))}
          </div>
          <div className="grid">
            {products.map((p) => (<ProductCard key={p.id} p={p} />))}
          </div>
          {products.length === 0 && <p className="muted">לא נמצאו מוצרים. <Link href="/quote" style={{ textDecoration: "underline" }}>אפשר לבקש הצעת מחיר</Link>.</p>}
          <p className="muted" style={{ marginTop: 28 }}>לא מצאתם? צריכים כמות חריגה או מוצר מותאם? <Link href="/quote" style={{ textDecoration: "underline", fontWeight: 700 }}>בקשו הצעת מחיר</Link>.</p>
        </div>
      </section>

      {campaigns.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap campaigns">
            {campaigns.map((c) => (
              <Link key={c.id} href={`/holidays/${c.slug}`} className="campaign">
                <b>{c.title}</b>
                <span>{c.deadline ? `להזמנה עד ${c.deadline.toLocaleDateString("he-IL")}` : "לצפייה במתנות"}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section" id="how">
        <div className="wrap">
          <div className="section-head"><h2>איך זה עובד</h2></div>
          <div className="steps">
            <div className="step"><h3>בוחרים מוצר וכמות</h3><p>רואים מיד את המחיר ליחידה ואת הסכום לפי מדרגת הכמות, ושולחים הזמנה עם הלוגו. אין חיוב באתר.</p></div>
            <div className="step"><h3>מאשרים הדמיה</h3><p>אנחנו בודקים את ההזמנה ושולחים הדמיה של המוצר עם הלוגו. מאשרים או מבקשים שינויים.</p></div>
            <div className="step"><h3>תשלום ואספקה</h3><p>משלמים בקישור מאובטח, מקבלים חשבונית מס, והמוצרים יוצאים לייצור ולמשלוח.</p></div>
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="wrap" style={{ maxWidth: 820 }}>
          <div className="section-head"><h2>שאלות נפוצות</h2></div>
          {FAQ.map((f) => (
            <details className="faq" key={f.q}><summary>{f.q}</summary><p className="muted">{f.a}</p></details>
          ))}
        </div>
      </section>
    </>
  );
}
