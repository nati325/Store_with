import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { saveImage } from "@/lib/uploads";

export const dynamic = "force-dynamic";

async function addTestimonial(fd: FormData) {
  "use server";
  requireAdmin();
  const s = (k: string, n: number) => String(fd.get(k) ?? "").trim().slice(0, n);
  if (!s("name", 80) || !s("text", 600)) redirect("/admin/social?error=" + encodeURIComponent("נא למלא שם וטקסט"));
  await db.testimonial.create({ data: { name: s("name", 80), role: s("role", 80), company: s("company", 80), text: s("text", 600), approved: fd.get("approved") === "on" } });
  revalidatePath("/admin/social"); revalidatePath("/");
}
async function toggleTestimonial(fd: FormData) {
  "use server";
  requireAdmin();
  const id = Number(fd.get("id")); const t = await db.testimonial.findUnique({ where: { id } });
  if (t) await db.testimonial.update({ where: { id }, data: { approved: !t.approved } });
  revalidatePath("/admin/social"); revalidatePath("/");
}
async function delTestimonial(fd: FormData) {
  "use server";
  requireAdmin();
  await db.testimonial.delete({ where: { id: Number(fd.get("id")) } });
  revalidatePath("/admin/social"); revalidatePath("/");
}
async function addLogo(fd: FormData) {
  "use server";
  requireAdmin();
  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  const f = fd.get("logo");
  if (!name || !(f instanceof File) || !f.size) redirect("/admin/social?error=" + encodeURIComponent("נא למלא שם ולבחור קובץ"));
  let url = "";
  try { url = await saveImage(f); } catch (e) { redirect("/admin/social?error=" + encodeURIComponent((e as Error).message)); }
  await db.clientLogo.create({ data: { name, imageUrl: url } });
  revalidatePath("/admin/social"); revalidatePath("/");
}
async function delLogo(fd: FormData) {
  "use server";
  requireAdmin();
  await db.clientLogo.delete({ where: { id: Number(fd.get("id")) } });
  revalidatePath("/admin/social"); revalidatePath("/");
}

export default async function Social({ searchParams }: { searchParams: { error?: string } }) {
  requireAdmin();
  const [ts, logos] = await Promise.all([db.testimonial.findMany({ orderBy: { id: "desc" } }), db.clientLogo.findMany({ orderBy: { id: "asc" } })]);
  return (
    <>
      <h1 style={{ fontSize: "2rem" }}>המלצות ולקוחות</h1>
      <p className="notice">להעלות רק המלצות ולוגואים אמיתיים, באישור הלקוח. המלצה מופיעה באתר רק אחרי שמסמנים אותה כמאושרת. כשאין תוכן, הקטעים פשוט לא מוצגים.</p>
      {searchParams.error && <p className="error" role="alert">{searchParams.error}</p>}
      <h2>המלצות</h2>
      {ts.map((t) => (
        <div className="ocard" key={t.id} style={{ gridTemplateColumns: "1fr auto auto" }}>
          <div><b>{t.name}</b>{t.company && ` · ${t.company}`} <span className="status" data-s={t.approved ? "PAID" : "NEW"}>{t.approved ? "מוצגת" : "ממתינה לאישור"}</span><p style={{ margin: "6px 0 0" }}>{t.text}</p></div>
          <form action={toggleTestimonial}><input type="hidden" name="id" value={t.id} /><button className="btn secondary small">{t.approved ? "הסתרה" : "אישור והצגה"}</button></form>
          <form action={delTestimonial}><input type="hidden" name="id" value={t.id} /><button className="btn secondary small">מחיקה</button></form>
        </div>
      ))}
      <form action={addTestimonial} className="panel admin-form" style={{ marginBottom: 32 }}>
        <div className="row">
          <div><label htmlFor="t-name">שם *</label><input id="t-name" name="name" required /></div>
          <div><label htmlFor="t-role">תפקיד</label><input id="t-role" name="role" /></div>
          <div><label htmlFor="t-company">חברה</label><input id="t-company" name="company" /></div>
        </div>
        <label htmlFor="t-text">טקסט ההמלצה *</label><textarea id="t-text" name="text" rows={3} required />
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" name="approved" style={{ width: "auto" }} /> הלקוח אישר פרסום, להציג באתר</label>
        <p><button className="btn">הוספת המלצה</button></p>
      </form>
      <h2>לוגואים של לקוחות</h2>
      {logos.map((l) => (
        <div className="ocard" key={l.id} style={{ gridTemplateColumns: "auto 1fr auto", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={l.imageUrl} alt={l.name} style={{ height: 40, width: "auto" }} />
          <b>{l.name}</b>
          <form action={delLogo}><input type="hidden" name="id" value={l.id} /><button className="btn secondary small">מחיקה</button></form>
        </div>
      ))}
      <form action={addLogo} className="panel admin-form">
        <label htmlFor="l-name">שם הלקוח *</label><input id="l-name" name="name" required />
        <label htmlFor="l-file">קובץ לוגו (PNG שקוף מומלץ) *</label><input id="l-file" name="logo" type="file" accept="image/png,image/jpeg,image/webp" required />
        <p><button className="btn">הוספת לוגו</button></p>
      </form>
    </>
  );
}
