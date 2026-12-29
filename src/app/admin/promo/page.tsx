import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import ConfirmButton from "@/components/ConfirmButton";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { flash } from "@/lib/flash";
import { getPromo } from "@/lib/promo";

export const dynamic = "force-dynamic";

async function save(fd: FormData) {
  "use server";
  await requireAdmin();
  const percent = Number(fd.get("percent"));
  if (!Number.isInteger(percent) || percent < 1 || percent > 50) redirect("/admin/promo?error=1");
  const data = { enabled: fd.get("enabled") === "on", bundle: fd.get("bundle") === "on", giftWrap: fd.get("giftWrap") === "on", percent };
  await db.promoConfig.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  flash("נשמר");
  revalidatePath("/", "layout");
}
async function remove(fd: FormData) {
  "use server";
  await requireAdmin();
  const c = await db.customer.findUnique({ where: { id: Number(fd.get("id")) || 0 } });
  if (c) await db.$transaction([db.subscriber.deleteMany({ where: { email: c.email } }), db.customer.delete({ where: { id: c.id } })]);
  flash("החשבון נמחק");
  revalidatePath("/admin/promo");
}

export default async function Promo({ searchParams }: { searchParams: { error?: string } }) {
  await requireAdmin();
  const [p, customers, total, subs, mailing] = await Promise.all([getPromo(), db.customer.findMany({ orderBy: { id: "desc" }, take: 200, select: { id: true, email: true, googleId: true, createdAt: true } }), db.customer.count(), db.subscriber.findMany({ where: { unsubscribedAt: null }, select: { email: true } }), db.subscriber.count({ where: { unsubscribedAt: null } })]);
  const agreed = new Set(subs.map((s) => s.email));
  return (
    <>
      <h1>מבצעים ונרשמים</h1>
      <p className="notice">כשמופעל, חלון הרשמה קופץ אחרי 10 שניות למי שלא מחובר, ולקוח רשום מקבל את ההנחה בהזמנה הראשונה. לפני שליחת דיוור צריך לבדוק את נוסח ההסכמה עם עורך דין.</p>
      {searchParams.error && <p className="error" role="alert">אחוז בין 1 ל-50, ותוקף בין 1 ל-90 ימים</p>}
      <form action={save} className="panel admin-form">
        <label className="check-row"><input type="checkbox" name="enabled" defaultChecked={p.enabled} /> חלון הרשמה והנחה להזמנה ראשונה</label>
        <div className="row">
          <div><label htmlFor="percent">אחוז הנחה</label><input id="percent" name="percent" type="number" min={1} max={50} required defaultValue={p.percent} /></div>
        </div>
        <label className="check-row"><input type="checkbox" name="bundle" defaultChecked={p.bundle} /> 3 במחיר 2 על צמידים (הזול חינם, בלי כפל עם קוד)</label>
        <p className="muted small">לפני הפעלה: לוודא שהרווח מחזיק עד שליש הנחה, ולעדכן את התקנון. כשמופעל, המבצע מופיע בפס העליון ובדף המוצר.</p>
        <label className="check-row"><input type="checkbox" name="giftWrap" defaultChecked={p.giftWrap} /> להציע אריזת מתנה ללא תוספת</label>
        <p className="muted small">להפעיל רק אם באמת יש אריזה. בהזמנת מתנה תעודת המשלוח מודפסת בלי מחירים. את החשבונית יש לשלוח לקונה במייל, לא בחבילה.</p>
        <p><button className="btn">שמירה</button></p>
      </form>
      <h2>לקוחות רשומים ({total})</h2>
      {mailing > 0 && <p><a className="btn secondary small" href="/admin/export/subscribers">ייצוא רשימת הדיוור ({mailing}) ל-CSV</a></p>}
      {customers.map((c) => (
        <div className="ocard" key={c.id} style={{ gridTemplateColumns: "1fr auto" }}>
          <div><b dir="ltr">{c.email}</b><div className="muted small">{c.createdAt.toLocaleDateString("he-IL")} · {c.googleId ? "Google" : "אימייל וסיסמה"}{agreed.has(c.email) && " · אישר דיוור"}</div></div>
          <form action={remove}><input type="hidden" name="id" value={c.id} /><ConfirmButton message={`למחוק את החשבון של ${c.email}?`}>מחיקה</ConfirmButton></form>
        </div>
      ))}
    </>
  );
}
