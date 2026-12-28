import { flash } from "@/lib/flash";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
async function toggle(fd: FormData) { "use server"; await requireAdmin(); const id = Number(fd.get("id")); const m = await db.contactMessage.findUnique({ where: { id } }); if (m) await db.contactMessage.update({ where: { id }, data: { status: m.status === "NEW" ? "DONE" : "NEW" } }); if (m) flash(m.status === "NEW" ? "הפנייה סומנה כטופלה" : "הפנייה חזרה לחדשה"); revalidatePath("/admin/messages"); }

export default async function Messages() {
  await requireAdmin();
  const list = await db.contactMessage.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 300 });
  return (
    <>
      <h1>פניות</h1>
      {list.map((m) => (
        <div className="ocard" key={m.id} style={{ gridTemplateColumns: "1fr auto" }}>
          <div><b>{m.name}</b> <span className="status" data-s={m.status === "NEW" ? "PENDING_PAYMENT" : "PAID"}>{m.status === "NEW" ? "חדשה" : "טופלה"}</span>
            <div className="muted">{m.createdAt.toLocaleString("he-IL")} · <a href={`mailto:${m.email}`}>{m.email}</a>{m.phone && <> · <a href={`tel:${m.phone}`}>{m.phone}</a></>}{m.product && ` · ${m.product}`}</div>
            <p style={{ margin: "8px 0 0", whiteSpace: "pre-wrap" }}>{m.message}</p></div>
          <form action={toggle}><input type="hidden" name="id" value={m.id} /><button className="btn secondary small">{m.status === "NEW" ? "סימון כטופלה" : "החזרה לחדשה"}</button></form>
        </div>
      ))}
      {!list.length && <p className="muted">אין פניות.</p>}
    </>
  );
}
