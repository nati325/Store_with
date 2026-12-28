import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { formatILS } from "@/lib/pricing";
import { isAvailable, soldSizes } from "@/lib/stock";
import SubmitButton from "@/components/SubmitButton";
import ProductFields from "@/components/ProductForm";
import { createProduct, toggleStock } from "./actions";

export const dynamic = "force-dynamic";
export default async function AdminProducts({ searchParams }: { searchParams: { error?: string } }) {
  await requireAdmin();
  const [products, collections] = await Promise.all([
    db.product.findMany({ orderBy: { id: "asc" } }),
    db.collection.findMany({ orderBy: { id: "asc" }, select: { title: true, tag: true } }),
  ]);
  return (
    <>
      <h1>מוצרים</h1>
      {searchParams.error && <p className="error" role="alert">{searchParams.error}</p>}
      <ul className="prows">
        {products.map((p) => {
          const ok = isAvailable(p), sold = soldSizes(p);
          return (
            <li className="ocard prow" key={p.id}>
              <div>
                <b>{p.name}</b> <span className="status" data-s={!p.active ? "CANCELLED" : ok ? "PAID" : "PENDING_PAYMENT"}>{!p.active ? "מושבת" : ok ? "במלאי" : "אזל"}</span>
                <div className="muted">{p.category} · {formatILS(p.price)} · <span dir="ltr">{p.slug}</span>{sold.length > 0 && ` · מידות שאזלו: ${sold.join(", ")}`}</div>
              </div>
              <form action={toggleStock}><input type="hidden" name="id" value={p.id} /><SubmitButton className="btn secondary small" aria-label={`${ok ? "סימון כאזל" : "החזרה למלאי"}: ${p.name}`}>{ok ? "סימון כאזל" : "החזרה למלאי"}</SubmitButton></form>
              <Link className="btn secondary small" href={`/admin/products/${p.id}`} aria-label={`עריכה: ${p.name}`}>עריכה</Link>
            </li>
          );
        })}
      </ul>
      <h2 style={{ marginTop: 32 }}>מוצר חדש</h2>
      <form action={createProduct} className="panel admin-form" key={products.length}>{/* מתאפס אחרי הוספה */}<ProductFields collections={collections} /><p><SubmitButton className="btn">הוספה</SubmitButton></p></form>
    </>
  );
}
