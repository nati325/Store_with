import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import ProductCard from "@/components/ProductCard";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: { slug: string } }) {
  const c = await db.collection.findUnique({ where: { slug: params.slug } });
  return c && c.active ? { title: c.title, description: c.intro.slice(0, 160) } : { title: "הדף לא נמצא" };
}
export default async function CollectionPage({ params }: { params: { slug: string } }) {
  const c = await db.collection.findUnique({ where: { slug: params.slug } });
  if (!c || !c.active) notFound();
  const products = (await db.product.findMany({ where: { active: true }, orderBy: { id: "asc" } })).filter((p) => p.tags.split(",").map((t) => t.trim()).includes(c.tag));
  return (
    <div className="wrap shop">
      <div className="crumbs"><Link href="/">ראשי</Link><span aria-hidden="true">/</span><span aria-current="page">{c.title}</span></div>
      <h1>{c.title}</h1>
      {c.intro && <p className="muted">{c.intro}</p>}
      <div className="grid">{products.map((p) => (<ProductCard key={p.id} p={p} />))}</div>
      {!products.length && <p className="muted">עוד אין תכשיטים בקולקציה הזו. <Link href="/shop" className="ul">לכל התכשיטים</Link>.</p>}
    </div>
  );
}
