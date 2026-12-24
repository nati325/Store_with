import Link from "next/link";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import { CATEGORIES, categoryBySlug } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: { c?: string } }) {
  const cat = categoryBySlug(searchParams.c);
  return { title: cat ? cat.name : "כל התכשיטים", description: cat ? `${cat.name}: ${cat.blurb}` : "כל תכשיטי הגברים: שרשראות, צמידים, תליונים וטבעות." };
}

export default async function Shop({ searchParams }: { searchParams: { c?: string; q?: string; sort?: string; focus?: string } }) {
  const cat = categoryBySlug(searchParams.c);
  const q = (searchParams.q ?? "").trim().toLowerCase();
  let products = await db.product.findMany({ where: { active: true, ...(cat ? { category: cat.name } : {}) }, orderBy: [{ featured: "desc" }, { id: "asc" }] });
  if (q) products = products.filter((p) => (p.name + " " + p.material + " " + p.description + " " + p.category).toLowerCase().includes(q));
  if (searchParams.sort === "price-asc") products.sort((a, b) => a.price - b.price);
  else if (searchParams.sort === "price-desc") products.sort((a, b) => b.price - a.price);
  else if (searchParams.sort === "new") products.sort((a, b) => b.id - a.id);
  products.sort((a, b) => Number(b.inStock) - Number(a.inStock));

  return (
    <div className="wrap shop">
      <h1>{cat ? cat.name : "כל התכשיטים"}</h1>
      {cat && <p className="muted">{cat.blurb}</p>}
      <nav className="chips" aria-label="קטגוריות">
        <Link className="chip" href="/shop" aria-current={!cat ? "page" : undefined}>הכל</Link>
        {CATEGORIES.map((c) => (<Link key={c.slug} className="chip" href={`/shop?c=${c.slug}`} aria-current={cat?.slug === c.slug ? "page" : undefined}>{c.name}</Link>))}
      </nav>
      <form className="toolbar" method="get" action="/shop" role="search">
        {cat && <input type="hidden" name="c" value={cat.slug} />}
        <label className="sr-only" htmlFor="q">חיפוש</label>
        <input id="q" type="search" name="q" defaultValue={searchParams.q ?? ""} placeholder="חיפוש: לבה, עור, עץ…" autoFocus={searchParams.focus === "search"} />
        <label className="sr-only" htmlFor="sort">מיון</label>
        <select id="sort" name="sort" defaultValue={searchParams.sort ?? ""}>
          <option value="">מומלצים</option>
          <option value="price-asc">מחיר: מהנמוך לגבוה</option>
          <option value="price-desc">מחיר: מהגבוה לנמוך</option>
          <option value="new">חדש</option>
        </select>
        <button className="btn secondary">חיפוש</button>
      </form>
      <p className="muted count" aria-live="polite">{products.length} תכשיטים</p>
      <div className="grid">{products.map((p) => (<ProductCard key={p.id} p={p} />))}</div>
      {products.length === 0 && <p>לא מצאנו. <Link href="/shop" className="ul">לכל התכשיטים</Link> או <Link href="/contact" className="ul">כתבו לנו</Link>.</p>}
    </div>
  );
}
