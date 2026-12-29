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
  const percent = Number(fd.get("percent")), days = Number(fd.get("days"));
  if (!Number.isInteger(percent) || percent < 1 || percent > 50 || !Number.isInteger(days) || days < 1 || days > 90) redirect("/admin/promo?error=1");
  const data = { enabled: fd.get("enabled") === "on", bundle: fd.get("bundle") === "on", giftWrap: fd.get("giftWrap") === "on", percent, days };
  await db.promoConfig.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  flash("נשמר");
  revalidatePath("/", "layout");
}
async function remove(fd: FormData) {
  "use server";
  await requireAdmin();
  await db.subscriber.deleteMany({ where: { id: Number(fd.get("id")) || 0 } });
  flash("הנרשם נמחק");
  revalidatePath("/admin/promo");
}

export default async function Promo({ searchParams }: { searchParams: { error?: string } }) {
  await requireAdmin();
  const [p, subs, total] = await Promise.all([getPromo(), db.subscriber.findMany({ orderBy: { id: "desc" }, take: 200 }), db.subscriber.count()]);
  return (
    <>
      <h1>מבצעים ונרשמים</h1>
      <p className="notice">כשמופעל, חלון הרשמה קופץ ללקוח אחרי 10 שניות בדף הבית, בחנות ובדפי מוצר. לפני שליחת דיוור צריך לבדוק את נוסח ההסכמה עם עורך דין.</p>
      {searchParams.error && <p className="error" role="alert">אחוז בין 1 ל-50, ותוקף בין 1 ל-90 ימים</p>}
      <form action={save} className="panel admin-form">
        <label className="check-row"><input type="checkbox" name="enabled" defaultChecked={p.enabled} /> להציג את חלון ההרשמה</label>
        <div className="row">
          <div><label htmlFor="percent">אחוז הנחה</label><input id="percent" name="percent" type="number" min={1} max={50} required defaultValue={p.percent} /></div>
          <div><label htmlFor="days">תוקף הקוד (ימים)</label><input id="days" name="days" type="number" min={1} max={90} required defaultValue={p.days} /></div>
        </div>
        <label className="check-row"><input type="checkbox" name="bundle" defaultChecked={p.bundle} /> 3 במחיר 2 על צמידים (הזול חינם, בלי כפל עם קוד)</label>
        <p className="muted small">לפני הפעלה: לוודא שהרווח מחזיק עד שליש הנחה, ולעדכן את התקנון. כשמופעל, המבצע מופיע בפס העליון ובדף המוצר.</p>
        <label className="check-row"><input type="checkbox" name="giftWrap" defaultChecked={p.giftWrap} /> להציע אריזת מתנה ללא תוספת</label>
        <p className="muted small">להפעיל רק אם באמת יש אריזה. בהזמנת מתנה תעודת המשלוח מודפסת בלי מחירים. את החשבונית יש לשלוח לקונה במייל, לא בחבילה.</p>
        <p><button className="btn">שמירה</button></p>
      </form>
      <h2>נרשמים ({total})</h2>
      {total > 0 && <p><a className="btn secondary small" href="/admin/export/subscribers">ייצוא ל-CSV (ללא מי שהוסרו)</a></p>}
      {subs.map((s) => (
        <div className="ocard" key={s.id} style={{ gridTemplateColumns: "1fr auto" }}>
          <div><b dir="ltr">{s.email}</b> <span className="status" data-s={s.unsubscribedAt ? "CANCELLED" : "PAID"}>{s.unsubscribedAt ? "הוסר" : "רשום"}</span><div className="muted small">{s.consentAt.toLocaleDateString("he-IL")} · <bdi dir="ltr">{s.code}</bdi> · {s.percent}%</div></div>
          <form action={remove}><input type="hidden" name="id" value={s.id} /><ConfirmButton message={`למחוק את ${s.email}?`}>מחיקה</ConfirmButton></form>
        </div>
      ))}
    </>
  );
}
