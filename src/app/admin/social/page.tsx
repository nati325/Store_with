import { flash } from "@/lib/flash";
import ConfirmButton from "@/components/ConfirmButton";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

async function addTestimonial(fd: FormData) {
  "use server";
  await requireAdmin();
  const s = (k: string, n: number) => String(fd.get(k) ?? "").trim().slice(0, n);
  if (!s("name", 80) || !s("text", 600)) redirect("/admin/social?error=" + encodeURIComponent("נא למלא שם וטקסט"));
  await db.testimonial.create({ data: { name: s("name", 80), role: s("role", 80), company: s("company", 80), text: s("text", 600), approved: fd.get("approved") === "on" } });
  flash("ההמלצה נוספה");
  revalidatePath("/admin/social"); revalidatePath("/");
}
async function toggleTestimonial(fd: FormData) {
  "use server";
  await requireAdmin();
  const id = Number(fd.get("id")); const t = await db.testimonial.findUnique({ where: { id } });
  if (t) await db.testimonial.update({ where: { id }, data: { approved: !t.approved } });
  if (t) flash(t.approved ? "ההמלצה הוסתרה" : "ההמלצה מוצגת באתר");
  revalidatePath("/admin/social"); revalidatePath("/");
}
async function delTestimonial(fd: FormData) {
  "use server";
  await requireAdmin();
  await db.testimonial.delete({ where: { id: Number(fd.get("id")) } });
  flash("ההמלצה נמחקה");
  revalidatePath("/admin/social"); revalidatePath("/");
}
export default async function Social({ searchParams }: { searchParams: { error?: string } }) {
  await requireAdmin();
  const ts = await db.testimonial.findMany({ orderBy: { id: "desc" } });
  return (
    <>
      <h1>המלצות</h1>
      <p className="notice">להעלות רק המלצות אמיתיות, באישור הלקוח. המלצה מופיעה באתר רק אחרי שמסמנים אותה כמאושרת. כשאין המלצות, הקטע לא מוצג.</p>
      {searchParams.error && <p className="error" role="alert">{searchParams.error}</p>}
      {ts.map((t) => (
        <div className="ocard" key={t.id} style={{ gridTemplateColumns: "1fr auto auto" }}>
          <div><b>{t.name}</b>{t.company && ` · ${t.company}`} <span className="status" data-s={t.approved ? "PAID" : "NEW"}>{t.approved ? "מוצגת" : "ממתינה לאישור"}</span><p style={{ margin: "6px 0 0" }}>{t.text}</p></div>
          <form action={toggleTestimonial}><input type="hidden" name="id" value={t.id} /><button className="btn secondary small">{t.approved ? "הסתרה" : "אישור והצגה"}</button></form>
          <form action={delTestimonial}><input type="hidden" name="id" value={t.id} /><ConfirmButton message={`למחוק את ההמלצה של ${t.name}?`}>מחיקה</ConfirmButton></form>
        </div>
      ))}
      <form action={addTestimonial} className="panel admin-form" style={{ marginBottom: 32 }}>
        <div className="row">
          <div><label htmlFor="t-name">שם *</label><input id="t-name" name="name" required /></div>
          <div><label htmlFor="t-role">פירוט (למשל עיר)</label><input id="t-role" name="role" /></div>
          
        </div>
        <label htmlFor="t-text">טקסט ההמלצה *</label><textarea id="t-text" name="text" rows={3} required />
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" name="approved" style={{ width: "auto" }} /> הלקוח אישר פרסום, להציג באתר</label>
        <p><button className="btn">הוספת המלצה</button></p>
      </form>
    </>
  );
}
