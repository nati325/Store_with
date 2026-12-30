import { BUNDLE_NAME, isBracelet } from "@/lib/bundle";
import { isAvailable } from "@/lib/stock";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import SortSelect from "@/components/SortSelect";
import { CATEGORIES, categoryBySlug } from "@/lib/catalog";
import { matches, MATERIALS, PRICES, type Filters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: { c?: string } }) {
  const cat = categoryBySlug(searchParams.c);
  return { title: cat ? cat.name : "כל התכשיטים", description: cat ? cat.intro : "כל תכשיטי הגברים: שרשראות, צמידים, תליונים וטבעות." };
}

export default async function Shop({ searchParams: raw }: { searchParams: Record<string, string | string[] | undefined> }) {
  // פרמטר שחוזר פעמיים בכתובת מגיע כמערך; לוקחים את הראשון
  const searchParams = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as { c?: string; q?: string; sort?: string; focus?: string } & Filters;
  const cat = categoryBySlug(searchParams.c);
  const bundleOn = (!cat || isBracelet({ category: cat.name })) && (await db.promoConfig.findUnique({ where: { id: 1 }, select: { bundle: true } }))?.bundle;
  const q = (searchParams.q ?? "").trim().toLowerCase();
  let products = await db.product.findMany({ where: { active: true, ...(cat ? { category: cat.name } : {}) }, orderBy: [{ featured: "desc" }, { id: "asc" }] });
  if (q) products = products.filter((p) => (p.name + " " + p.material + " " + p.description + " " + p.category).toLowerCase().includes(q));
  const sizes = Array.from(new Set(products.flatMap((p) => p.sizes.split(",").map((x) => x.trim()).filter(Boolean))));
  products = products.filter((p) => matches(p, searchParams));
  const filtered = !!(searchParams.m || searchParams.size || searchParams.price || searchParams.stock);
  // "הנמכרים ביותר" מוצג רק כשיש מכירות אמיתיות
  const hasSales = (await db.orderItem.count({ where: { order: { paidAt: { not: null } } } })) > 0;
  const sort = searchParams.sort;
  if (sort === "price-asc") products.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") products.sort((a, b) => b.price - a.price);
  else if (sort === "new") products.sort((a, b) => b.id - a.id);
  else if (sort === "best") {
    const sold = await db.orderItem.groupBy({ by: ["productId"], _sum: { qty: true }, where: { order: { paidAt: { not: null } } } });
    const m = new Map(sold.map((s) => [s.productId, s._sum.qty ?? 0]));
    products.sort((a, b) => (m.get(b.id) ?? 0) - (m.get(a.id) ?? 0));
  }
  products.sort((a, b) => Number(isAvailable(b)) - Number(isAvailable(a)));
  const keep = new URLSearchParams(Object.entries({ c: cat?.slug, sort }).filter((e): e is [string, string] => !!e[1])).toString();
  const clearHref = keep ? `/shop?${keep}` : "/shop";
  const title = cat ? cat.name : sort === "new" ? "חדש באתר" : sort === "best" ? "הנמכרים ביותר" : "כל התכשיטים";

  return (
    <div className="wrap shop">
      <header className="shop-head">
        <h1>{title}</h1>
        <p>{cat ? cat.intro : "תכשיטים פשוטים לגבר מאבן, עץ, עור וחבל. שרשרת עם כמה חרוזים, צמיד שלא מורידים."}</p>
        {bundleOn && cat?.slug === "bead-bracelets" && <p className="promo-line">{BUNDLE_NAME}: הזול מהשלושה חינם. לא כולל פריטים במבצע.</p>}
      </header>
            <nav className="chips" aria-label="קטגוריות">
        <Link className="chip" href="/shop" aria-current={!cat ? "page" : undefined}>הכל</Link>
        {CATEGORIES.map((c) => (<Link key={c.slug} className="chip" href={`/shop?c=${c.slug}`} aria-current={cat?.slug === c.slug ? "page" : undefined}>{c.name}</Link>))}
      </nav>
      <div className="shop-bar">
        <details className="filter" key={JSON.stringify(searchParams)} open={searchParams.focus === "search" || undefined}>
          <summary>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M20 20l-4.6-4.6" /></svg>
            {filtered || q ? "סינון פעיל" : "סינון וחיפוש"}
          </summary>
          <div className="filter-body">
            <form className="toolbar" method="get" action="/shop" role="search">
              {cat && <input type="hidden" name="c" value={cat.slug} />}
              {sort && <input type="hidden" name="sort" value={sort} />}
              <label>חיפוש<input type="search" name="q" defaultValue={searchParams.q ?? ""} placeholder="לבה, עור, עץ" autoFocus={searchParams.focus === "search"} /></label>
              <label>חומר<select name="m" defaultValue={searchParams.m ?? ""}><option value="">הכל</option>{MATERIALS.map((m) => (<option key={m.key} value={m.key}>{m.label}</option>))}</select></label>
              <label>מידה<select name="size" defaultValue={searchParams.size ?? ""}><option value="">הכל</option>{sizes.map((x) => (<option key={x} value={x}>{x}</option>))}</select></label>
              <label>מחיר<select name="price" defaultValue={searchParams.price ?? ""}><option value="">הכל</option>{PRICES.map((x) => (<option key={x.key} value={x.key}>{x.label}</option>))}</select></label>
              <label className="check-row"><input type="checkbox" name="stock" value="1" defaultChecked={!!searchParams.stock} />רק מה שבמלאי</label>
              <button className="btn">הצגה</button>
              {(filtered || q) && <Link className="ul" href={clearHref}>ניקוי הסינון</Link>}
            </form>
          </div>
        </details>
        <Suspense><SortSelect hasSales={hasSales} /></Suspense>
      </div>
      <p className="count" aria-live="polite">{products.length} תכשיטים{(filtered || q) && <> · <Link className="ul clear-filter" href={clearHref}>ניקוי הסינון</Link></>}</p>
      <h2 className="sr-only">תוצאות</h2>
        <div className="grid">{products.map((p) => (<ProductCard key={p.id} p={p} />))}</div>
      {products.length === 0 && <p>לא מצאנו. <Link href="/shop" className="ul">לכל התכשיטים</Link> או <Link href="/contact" className="ul">כתבו לנו</Link>.</p>}
    </div>
  );
}
