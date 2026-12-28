import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { formatILS } from "@/lib/pricing";
import ProductFields from "@/components/ProductForm";
import { createProduct } from "./actions";

export const dynamic = "force-dynamic";
export default async function AdminProducts({ searchParams }: { searchParams: { error?: string } }) {
  await requireAdmin();
  const products = await db.product.findMany({ orderBy: { id: "asc" } });
  return (
    <>
      <h1>מוצרים</h1>
      {searchParams.error && <p className="error" role="alert">{searchParams.error}</p>}
      <table className="plain panel">
        <thead><tr><th scope="col">שם</th><th scope="col">קטגוריה</th><th scope="col">מחיר</th><th scope="col">מצב</th><th scope="col"><span className="sr-only">פעולות</span></th></tr></thead>
        <tbody>{products.map((p) => (
          <tr key={p.id}><td>{p.name}<div className="muted" dir="ltr" style={{ textAlign: "end" }}>{p.slug}</div></td><td>{p.category}</td><td>{formatILS(p.price)}</td>
            <td><span className="status" data-s={!p.active ? "CANCELLED" : p.inStock ? "PAID" : "PENDING_PAYMENT"}>{!p.active ? "מושבת" : p.inStock ? "במלאי" : "אזל"}</span></td>
            <td><Link className="btn secondary small" href={`/admin/products/${p.id}`}>עריכה</Link></td></tr>
        ))}</tbody>
      </table>
      <h2 style={{ marginTop: 32 }}>מוצר חדש</h2>
      <form action={createProduct} className="panel admin-form"><ProductFields /><p><button className="btn">הוספה</button></p></form>
    </>
  );
}
