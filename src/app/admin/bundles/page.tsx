import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { TIERS } from "@/lib/bundles";

export const dynamic = "force-dynamic";

const clean = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

async function create(fd: FormData) {
  "use server";
  requireAdmin();
  const name = String(fd.get("name") ?? "").trim(), slug = clean(String(fd.get("slug") ?? ""));
  const tier = String(fd.get("tier")); if (!(tier in TIERS)) return;
  if (!name || !slug) redirect("/admin/bundles?error=" + encodeURIComponent("נא למלא שם ומזהה"));
  if (await db.bundle.findUnique({ where: { slug } })) redirect("/admin/bundles?error=" + encodeURIComponent("המזהה כבר קיים"));
  const items: { productId: number; perRecipient: number }[] = [];
  for (const [k, v] of fd.entries()) { const m = /^qty_(\d+)$/.exec(k); const n = parseInt(String(v), 10); if (m && n > 0) items.push({ productId: Number(m[1]), perRecipient: Math.min(n, 50) }); }
  if (!items.length) redirect("/admin/bundles?error=" + encodeURIComponent("נא לבחור לפחות מוצר אחד"));
  await db.bundle.create({ data: { name, slug, tier, description: String(fd.get("description") ?? "").trim().slice(0, 600), items: { create: items } } });
  revalidatePath("/admin/bundles"); redirect("/admin/bundles");
}
async function toggle(fd: FormData) {
  "use server";
  requireAdmin();
  const id = Number(fd.get("id")); const b = await db.bundle.findUnique({ where: { id } });
  if (b) await db.bundle.update({ where: { id }, data: { active: !b.active } });
  revalidatePath("/admin/bundles");
}
async function remove(fd: FormData) {
  "use server";
  requireAdmin();
  await db.bundle.delete({ where: { id: Number(fd.get("id")) } });
  revalidatePath("/admin/bundles");
}

export default async function AdminBundles({ searchParams }: { searchParams: { error?: string } }) {
  requireAdmin();
  const [bundles, products] = await Promise.all([
    db.bundle.findMany({ orderBy: { id: "asc" }, include: { items: { include: { product: true } } } }),
    db.product.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
  ]);
  return (
    <>
      <h1 style={{ fontSize: "2rem" }}>חבילות</h1>
      <p className="muted">חבילה היא כמה מוצרים לכל מקבל. שלוש החבילות הפעילות הראשונות מופיעות בדף הבית, לפי רמה.</p>
      {searchParams.error && <p className="error" role="alert">{searchParams.error}</p>}
      {bundles.map((b) => (
        <div className="ocard" key={b.id} style={{ gridTemplateColumns: "1fr auto auto" }}>
          <div><b>{b.name}</b> <span className="badge-mini">{TIERS[b.tier]}</span> <span className="status" data-s={b.active ? "PAID" : "CANCELLED"}>{b.active ? "פעילה" : "מושבתת"}</span>
            <div className="muted">/bundles/{b.slug} · {b.items.map((i) => `${i.product.name}${i.perRecipient > 1 ? ` ×${i.perRecipient}` : ""}`).join(", ")}</div></div>
          <form action={toggle}><input type="hidden" name="id" value={b.id} /><button className="btn secondary small">{b.active ? "השבתה" : "הפעלה"}</button></form>
          <form action={remove}><input type="hidden" name="id" value={b.id} /><button className="btn secondary small">מחיקה</button></form>
        </div>
      ))}
      <h2 style={{ marginTop: 32 }}>חבילה חדשה</h2>
      <form action={create} className="panel admin-form">
        <label htmlFor="name">שם *</label><input id="name" name="name" required />
        <div className="row">
          <div><label htmlFor="slug">מזהה בכתובת (אנגלית) *</label><input id="slug" name="slug" required dir="ltr" /></div>
          <div><label htmlFor="tier">רמה</label><select id="tier" name="tier" defaultValue="recommended">{Object.entries(TIERS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}</select></div>
        </div>
        <label htmlFor="description">תיאור</label><textarea id="description" name="description" rows={2} />
        <fieldset style={{ border: 0, padding: 0, margin: "14px 0 0" }}>
          <legend className="muted">כמות מכל מוצר לכל מקבל (0 = לא בחבילה)</legend>
          {products.map((p) => (
            <label key={p.id} style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input type="number" name={`qty_${p.id}`} min={0} max={50} defaultValue={0} style={{ width: 80 }} aria-label={`כמות ${p.name} למקבל`} /> {p.name}
            </label>
          ))}
        </fieldset>
        <p><button className="btn">הוספה</button></p>
      </form>
    </>
  );
}
