"use client";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function Form() {
  const sp = useSearchParams();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState(""); const [field, setField] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setField(""); setState("busy");
    const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget).entries()));
    let res: Response, j: { error?: string; field?: string };
    try {
      res = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body });
      j = await res.json().catch(() => ({}));
    } catch { setErr("אין חיבור לאינטרנט. ההודעה נשמרה כאן, נסו לשלוח שוב."); setState("idle"); return; }
    if (!res.ok) { setErr(j.error ?? "שגיאה בשליחה. נסו שוב."); setField(j.field ?? ""); setState("idle"); return; }
    setState("done");
  }
  if (state === "done") return (<div className="done"><div className="check" aria-hidden="true">✓</div><h1>תודה, קיבלנו</h1><p className="muted">נחזור אליך בהקדם.</p></div>);
  return (
    <>
      <h1>צור קשר</h1>
      <p className="muted">שאלה על מידה, הזמנה או תכשיט? כתבו לנו.</p>
      <form onSubmit={submit} className="panel" noValidate={false}>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
        <div className="row">
          <div><label htmlFor="name">שם *</label><input id="name" name="name" autoComplete="name" required aria-invalid={field === "name" || undefined} /></div>
          <div><label htmlFor="phone">טלפון</label><input id="phone" name="phone" type="tel" autoComplete="tel" /></div>
        </div>
        <label htmlFor="email">אימייל *</label><input id="email" name="email" type="email" autoComplete="email" required aria-invalid={field === "email" || undefined} />
        <label htmlFor="product">על איזה תכשיט? (אופציונלי)</label><input id="product" name="product" defaultValue={sp.get("product") ?? ""} />
        <label htmlFor="message">הודעה *</label><textarea id="message" name="message" rows={5} required aria-invalid={field === "message" || undefined} />
        {err && <p className="error" role="alert">{err}</p>}
        <p style={{ marginTop: 16 }}><button className="btn" disabled={state === "busy"}>{state === "busy" ? "שולחים…" : "שליחה"}</button></p>
      </form>
    </>
  );
}
export default function Contact() {
  return (
    <div className="wrap page contact-grid">
      <div><Suspense><Form /></Suspense></div>
      <aside className="contact-side" aria-label="מידע נוסף">
        <h2>לפני שכותבים</h2>
        <ul>
          <li><Link href="/size-guide">איך בוחרים מידה</Link></li>
          <li><Link href="/#faq">משלוחים והחזרות: שאלות נפוצות</Link></li>
          <li><Link href="/terms">תקנון ומדיניות ביטול</Link></li>
        </ul>
        <p className="muted">יש לכם מספר הזמנה? כתבו אותו בהודעה.</p>
      </aside>
    </div>
  );
}
