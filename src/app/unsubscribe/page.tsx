import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "הסרה מהדיוור", robots: { index: false } };

async function remove(fd: FormData) {
  "use server";
  const t = String(fd.get("t") ?? "");
  const s = /^[a-f0-9]{32}$/.test(t) ? await db.subscriber.findUnique({ where: { token: t } }) : null;
  if (!s) redirect("/unsubscribe?bad=1");
  if (!s.unsubscribedAt) await db.subscriber.update({ where: { id: s.id }, data: { unsubscribedAt: new Date() } });
  redirect("/unsubscribe?done=1");
}

export default function Unsubscribe({ searchParams }: { searchParams: { t?: string; done?: string; bad?: string } }) {
  return (
    <div className="wrap legal page">
      <h1>הסרה מהדיוור</h1>
      {searchParams.bad && <p className="error" role="alert">הקישור לא תקין. כתבו לנו ונסיר ידנית.</p>}
      {searchParams.done ? <p role="status">הכתובת הוסרה. לא תקבלו מאיתנו דיוור פרסומי.</p>
        : searchParams.t ? <form action={remove}><input type="hidden" name="t" value={searchParams.t} /><p>לאשר הסרה מרשימת הדיוור?</p><button className="btn">להסרה</button></form>
        : <p>כדי להסיר את הכתובת, לחצו על קישור ההסרה שבמייל שקיבלתם.</p>}
    </div>
  );
}
