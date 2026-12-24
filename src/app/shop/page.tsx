import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import SortSelect from "@/components/SortSelect";
import { CATEGORIES, categoryBySlug } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: { c?: string } }) {
  const cat = categoryBySlug(searchParams.c);
  return { title: cat ? cat.name : "כל התכשיטים", description: cat ? cat.intro : "כל תכשיטי הגברים: שרשראות, צמידים, תליונים וטבעות." };
}

export default async function Shop({ searchParams }: { searchParams: { c?: string; q?: string; sort?: string; focus?: string } }) {
  const cat = categoryBySlug(searchParams.c);
  const q = (searchParams.q ?? "").trim().toLowerCase();
  let products = await db.product.findMany({ where: { active: true, ...(cat ? { category: cat.name } : {}) }, orderBy: [{ featured: "desc" }, { id: "asc" }] });
  if (q) products = products.filter((p) => (p.name + " " + p.material + " " + p.description + " " + p.category).toLowerCase().includes(q));
  const sort = searchParams.sort;
  if (sort === "price-asc") products.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") products.sort((a, b) => b.price - a.price);
  else if (sort === "new") products.sort((a, b) => b.id - a.id);
  else if (sort === "best") {
    const sold = await db.orderItem.groupBy({ by: ["productId"], _sum: { qty: true }, where: { order: { paidAt: { not: null } } } });
    const m = new Map(sold.map((s) => [s.productId, s._sum.qty ?? 0]));
    products.sort((a, b) => (m.get(b.id) ?? 0) - (m.get(a.id) ?? 0));
  }
  products.sort((a, b) => Number(b.inStock) - Number(a.inStock));
  const title = cat ? cat.name : sort === "new" ? "חדש באתר" : sort === "best" ? "הנמכרים ביותר" : "כל התכשיטים";

  return (
    <div className="wrap shop">
      <header className="shop-head">
        <h1>{title}</h1>
        <p>{cat ? cat.intro : "תכשיטים פשוטים לגבר מאבן, עץ, עור וחבל. שרשרת עם כמה חרוזים, צמיד שלא מורידים."}</p>
      </header>
      <div className="shop-bar">
        <details className="filter" open={!!q || searchParams.focus === "search" || undefined}>
          <summary>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 7h11M18 7h3M3 17h3M10 17h11" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>
            סינון
          </summary>
          <div className="filter-body">
            <nav className="chips" aria-label="קטגוריות">
              <Link className="chip" href="/shop" aria-current={!cat ? "page" : undefined}>הכל</Link>
              {CATEGORIES.map((c) => (<Link key={c.slug} className="chip" href={`/shop?c=${c.slug}`} aria-current={cat?.slug === c.slug ? "page" : undefined}>{c.name}</Link>))}
            </nav>
            <form className="toolbar" method="get" action="/shop" role="search">
              {cat && <input type="hidden" name="c" value={cat.slug} />}
              {sort && <input type="hidden" name="sort" value={sort} />}
              <label className="sr-only" htmlFor="q">חיפוש</label>
              <input id="q" type="search" name="q" defaultValue={searchParams.q ?? ""} placeholder="חיפוש: לבה, עור, עץ…" autoFocus={searchParams.focus === "search"} />
              <button className="btn secondary">חיפוש</button>
            </form>
          </div>
        </details>
        <Suspense><SortSelect /></Suspense>
      </div>
      <p className="count" aria-live="polite">{products.length} תכשיטים</p>
      <div className="grid">{products.map((p) => (<ProductCard key={p.id} p={p} />))}</div>
      {products.length === 0 && <p>לא מצאנו. <Link href="/shop" className="ul">לכל התכשיטים</Link> או <Link href="/contact" className="ul">כתבו לנו</Link>.</p>}
    </div>
  );
}
