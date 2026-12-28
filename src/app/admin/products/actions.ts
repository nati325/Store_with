"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { MAX_IMAGES, readImage } from "@/lib/uploads";
import { SIZE_KINDS, parseSizes } from "@/lib/sizes";
import { SPEC_ERROR, SPEC_FIELDS, parseSpec, type SpecValues } from "@/lib/spec";

function fields(fd: FormData) {
  const s = (k: string, n = 300) => String(fd.get(k) ?? "").trim().slice(0, n);
  const name = s("name", 120);
  const slug = s("slug", 80).toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const price = Math.round(parseFloat(s("price")) * 100);
  const compare = Math.round((parseFloat(s("compareAtPrice")) || 0) * 100);
  if (!name || !slug || !(price > 0)) return null;
  const spec: SpecValues = {};
  for (const f of SPEC_FIELDS) {
    const v = parseSpec(String(fd.get(f.key) ?? ""));
    if (v === undefined) return null;
    spec[f.key] = v;
  }
  const sizeKind = s("sizeKind") in SIZE_KINDS ? s("sizeKind") : "";
  return {
    ...spec, name, slug, price, compareAtPrice: compare > price ? compare : 0, category: s("category", 60), description: s("description", 2000),
    material: s("material", 200), care: s("care", 300), sizeKind, sizes: sizeKind ? parseSizes(s("sizes")).slice(0, 12).join(",") : "",
    tags: s("tags").toLowerCase().split(",").map((t) => t.trim().replace(/[^a-z0-9-]/g, "")).filter(Boolean).join(","),
    inStock: fd.get("inStock") === "on", featured: fd.get("featured") === "on", active: fd.get("active") === "on",
  };
}
const fieldsError = (fd: FormData) => (SPEC_FIELDS.some((f) => parseSpec(String(fd.get(f.key) ?? "")) === undefined) ? SPEC_ERROR : "נא למלא שם, מזהה ומחיר תקינים");
async function imagesFrom(fd: FormData) {
  const files = fd.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  return Promise.all(files.map(readImage));
}

export async function createProduct(fd: FormData) {
  await requireAdmin();
  const d = fields(fd);
  if (!d) redirect("/admin/products?error=" + encodeURIComponent(fieldsError(fd)));
  if (await db.product.findUnique({ where: { slug: d.slug } })) redirect("/admin/products?error=" + encodeURIComponent("המזהה כבר קיים"));
  let images: Awaited<ReturnType<typeof imagesFrom>> = [];
  try { images = await imagesFrom(fd); } catch (e) { redirect("/admin/products?error=" + encodeURIComponent((e as Error).message)); }
  if (images.length > MAX_IMAGES) redirect("/admin/products?error=" + encodeURIComponent(`עד ${MAX_IMAGES} תמונות למוצר`));
  const p = await db.product.create({ data: d });
  const ids: number[] = [];
  for (const img of images) ids.push((await db.productImage.create({ data: { ...img, productId: p.id }, select: { id: true } })).id);
  if (ids.length) await db.product.update({ where: { id: p.id }, data: { imageUrl: `/api/img/${ids[0]}` } });
  revalidatePath("/admin/products"); redirect("/admin/products");
}

export async function updateProduct(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id")); const back = `/admin/products/${id}`;
  const d = fields(fd);
  if (!d) redirect(back + "?error=" + encodeURIComponent(fieldsError(fd)));
  if (await db.product.findFirst({ where: { slug: d.slug, NOT: { id } } })) redirect(back + "?error=" + encodeURIComponent("המזהה כבר קיים במוצר אחר"));
  const old = await db.product.findUnique({ where: { id }, include: { images: { select: { id: true }, orderBy: { id: "asc" } } } });
  if (!old) redirect("/admin/products");
  let added: Awaited<ReturnType<typeof imagesFrom>> = [];
  try { added = await imagesFrom(fd); } catch (e) { redirect(back + "?error=" + encodeURIComponent((e as Error).message)); }
  const removed = new Set(fd.getAll("remove").map(String));
  const gone = old.images.filter((i) => removed.has(`/api/img/${i.id}`)).map((i) => i.id);
  if (old.images.length - gone.length + added.length > MAX_IMAGES) redirect(back + "?error=" + encodeURIComponent(`עד ${MAX_IMAGES} תמונות למוצר`));
  await db.productImage.deleteMany({ where: { id: { in: gone }, productId: id } });
  const left = old.images.filter((i) => !gone.includes(i.id)).map((i) => `/api/img/${i.id}`);
  for (const img of added) left.push(`/api/img/${(await db.productImage.create({ data: { ...img, productId: id }, select: { id: true } })).id}`);
  // הראשית: מה שנבחר, אחרת הקיימת, אחרת התמונה הראשונה שנשארה
  const usable = (u: string) => !!u && !removed.has(u) && (u === old.imageUrl || left.includes(u));
  const chosen = String(fd.get("main") ?? "");
  const imageUrl = usable(chosen) ? chosen : usable(old.imageUrl) ? old.imageUrl : left[0] ?? "";
  await db.product.update({ where: { id }, data: { ...d, imageUrl } });
  revalidatePath("/admin/products"); redirect(back + "?saved=1");
}

export async function deleteProduct(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (await db.orderItem.count({ where: { productId: id } })) redirect(`/admin/products/${id}?error=` + encodeURIComponent("אי אפשר למחוק מוצר שהוזמן. אפשר להשבית אותו"));
  await db.product.delete({ where: { id } });
  revalidatePath("/admin/products"); redirect("/admin/products");
}
