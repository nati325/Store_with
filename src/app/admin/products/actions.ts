"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { saveImage } from "@/lib/uploads";
import { SIZE_KINDS, parseSizes } from "@/lib/sizes";

function fields(fd: FormData) {
  const s = (k: string, n = 300) => String(fd.get(k) ?? "").trim().slice(0, n);
  const name = s("name", 120);
  const slug = s("slug", 80).toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const price = Math.round(parseFloat(s("price")) * 100);
  const compare = Math.round((parseFloat(s("compareAtPrice")) || 0) * 100);
  if (!name || !slug || !(price > 0)) return null;
  const sizeKind = s("sizeKind") in SIZE_KINDS ? s("sizeKind") : "";
  return {
    name, slug, price, compareAtPrice: compare > price ? compare : 0, category: s("category", 60), description: s("description", 2000),
    material: s("material", 200), care: s("care", 300), sizeKind, sizes: sizeKind ? parseSizes(s("sizes")).slice(0, 12).join(",") : "",
    tags: s("tags").toLowerCase().split(",").map((t) => t.trim().replace(/[^a-z0-9-]/g, "")).filter(Boolean).join(","),
    inStock: fd.get("inStock") === "on", featured: fd.get("featured") === "on", active: fd.get("active") === "on",
  };
}
async function imageFrom(fd: FormData) { const f = fd.get("image"); return f instanceof File && f.size > 0 ? saveImage(f) : undefined; }

export async function createProduct(fd: FormData) {
  requireAdmin();
  const d = fields(fd);
  if (!d) redirect("/admin/products?error=" + encodeURIComponent("נא למלא שם, מזהה ומחיר תקינים"));
  if (await db.product.findUnique({ where: { slug: d.slug } })) redirect("/admin/products?error=" + encodeURIComponent("המזהה כבר קיים"));
  let imageUrl = "";
  try { imageUrl = (await imageFrom(fd)) ?? ""; } catch (e) { redirect("/admin/products?error=" + encodeURIComponent((e as Error).message)); }
  await db.product.create({ data: { ...d, imageUrl } });
  revalidatePath("/admin/products"); redirect("/admin/products");
}

export async function updateProduct(fd: FormData) {
  requireAdmin();
  const id = Number(fd.get("id")); const back = `/admin/products/${id}`;
  const d = fields(fd);
  if (!d) redirect(back + "?error=" + encodeURIComponent("נא למלא שם, מזהה ומחיר תקינים"));
  if (await db.product.findFirst({ where: { slug: d.slug, NOT: { id } } })) redirect(back + "?error=" + encodeURIComponent("המזהה כבר קיים במוצר אחר"));
  let imageUrl: string | undefined;
  try { imageUrl = await imageFrom(fd); } catch (e) { redirect(back + "?error=" + encodeURIComponent((e as Error).message)); }
  if (imageUrl === undefined && fd.get("removeImage")) imageUrl = "";
  await db.product.update({ where: { id }, data: { ...d, ...(imageUrl !== undefined ? { imageUrl } : {}) } });
  revalidatePath("/admin/products"); redirect(back + "?saved=1");
}

export async function deleteProduct(fd: FormData) {
  requireAdmin();
  const id = Number(fd.get("id"));
  if (await db.orderItem.count({ where: { productId: id } })) redirect(`/admin/products/${id}?error=` + encodeURIComponent("אי אפשר למחוק מוצר שהוזמן. אפשר להשבית אותו"));
  await db.product.delete({ where: { id } });
  revalidatePath("/admin/products"); redirect("/admin/products");
}
