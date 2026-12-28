import { parseId } from "@/lib/input";
import ConfirmButton from "@/components/ConfirmButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import ProductFields from "@/components/ProductForm";
import { updateProduct, deleteProduct } from "../actions";

export const dynamic = "force-dynamic";
export default async function EditProduct({ params, searchParams }: { params: { id: string }; searchParams: { error?: string } }) {
  await requireAdmin();
  const p = await db.product.findUnique({ where: { id: parseId(params.id) ?? 0 }, include: { images: { select: { id: true }, orderBy: { id: "asc" } } } });
  if (!p) notFound();
  const collections = await db.collection.findMany({ orderBy: { id: "asc" }, select: { title: true, tag: true } });
  return (
    <>
      <p><Link href="/admin/products" className="muted">← כל המוצרים</Link></p>
      <h1>עריכת מוצר</h1>
      {searchParams.error && <p className="error" role="alert">{searchParams.error}</p>}
      <form action={updateProduct} className="panel admin-form"><input type="hidden" name="id" value={p.id} /><ProductFields p={p} collections={collections} /><p style={{ marginTop: 16 }}><button className="btn">שמירה</button></p></form>
      <form action={deleteProduct} className="panel admin-form" style={{ marginTop: 16 }}><input type="hidden" name="id" value={p.id} /><p className="muted">מחיקה אפשרית רק למוצר שלא הוזמן. אחרת, השביתו אותו.</p><ConfirmButton message={`למחוק את "${p.name}"? אי אפשר לשחזר.`}>מחיקת המוצר</ConfirmButton></form>
    </>
  );
}
