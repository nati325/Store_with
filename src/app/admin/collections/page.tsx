import { flash } from "@/lib/flash";
import ConfirmButton from "@/components/ConfirmButton";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
const clean = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
async function create(fd: FormData) {
  "use server";
  await requireAdmin();
  const slug = clean(String(fd.get("slug") ?? "")), tag = clean(String(fd.get("tag") ?? "")), title = String(fd.get("title") ?? "").trim();
  if (!slug || !tag || !title) redirect("/admin/collections?error=" + encodeURIComponent("נא למלא כותרת, מזהה ותגית"));
  if (await db.collection.findUnique({ where: { slug } })) redirect("/admin/collections?error=" + encodeURIComponent("המזהה כבר קיים"));
  await db.collection.create({ data: { slug, tag, title, intro: String(fd.get("intro") ?? "").trim().slice(0, 300) } });
  flash("הקולקציה נוספה"); revalidatePath("/admin/collections"); redirect("/admin/collections");
}
async function toggle(fd: FormData) { "use server"; await requireAdmin(); const id = Number(fd.get("id")); const c = await db.collection.findUnique({ where: { id } }); if (c) await db.collection.update({ where: { id }, data: { active: !c.active } }); if (c) flash(c.active ? "הקולקציה הושבתה" : "הקולקציה הופעלה"); revalidatePath("/admin/collections"); }
async function remove(fd: FormData) { "use server"; await requireAdmin(); await db.collection.delete({ where: { id: Number(fd.get("id")) } }); flash("הקולקציה נמחקה"); revalidatePath("/admin/collections"); }

export default async function Collections({ searchParams }: { searchParams: { error?: string } }) {
  await requireAdmin();
  const list = await db.collection.findMany({ orderBy: { id: "desc" } });
  return (
    <>
      <h1>קולקציות</h1>
      <p className="muted">קולקציה היא דף שמציג את המוצרים עם אותה תגית (למשל "מתנה לאבא"). קולקציות פעילות מופיעות בדף הבית.</p>
      {searchParams.error && <p className="error" role="alert">{searchParams.error}</p>}
      {list.map((c) => (
        <div className="ocard" key={c.id} style={{ gridTemplateColumns: "1fr auto auto" }}>
          <div><b>{c.title}</b> <span className="status" data-s={c.active ? "PAID" : "CANCELLED"}>{c.active ? "פעילה" : "מושבתת"}</span><div className="muted">/collections/{c.slug} · תגית: {c.tag}</div></div>
          <form action={toggle}><input type="hidden" name="id" value={c.id} /><button className="btn secondary small">{c.active ? "השבתה" : "הפעלה"}</button></form>
          <form action={remove}><input type="hidden" name="id" value={c.id} /><ConfirmButton message={`למחוק את הקולקציה "${c.title}"?`}>מחיקה</ConfirmButton></form>
        </div>
      ))}
      <h2 style={{ marginTop: 32 }}>קולקציה חדשה</h2>
      <form action={create} className="panel admin-form">
        <label htmlFor="title">כותרת *</label><input id="title" name="title" required />
        <div className="row">
          <div><label htmlFor="slug">מזהה בכתובת *</label><input id="slug" name="slug" required dir="ltr" /></div>
          <div><label htmlFor="tag">תגית מוצרים *</label><input id="tag" name="tag" required dir="ltr" /></div>
        </div>
        <label htmlFor="intro">פתיח</label><input id="intro" name="intro" />
        <p><button className="btn">הוספה</button></p>
      </form>
    </>
  );
}
