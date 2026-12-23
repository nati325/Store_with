"use client";
import { useState } from "react";

/** יצירת קישור להצעת מחיר לשליחה למנהל לאישור. */
export default function ShareQuote({ lines }: { lines: { productId: number; qty: number }[] }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const [company, setCompany] = useState("");

  async function create() {
    setErr(""); setState("busy");
    const res = await fetch("/api/shared-quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines, company }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setErr(j.error ?? "שגיאה ביצירת ההצעה"); setState("idle"); return; }
    setUrl(new URL(j.path, window.location.origin).toString()); setState("done");
  }
  const msg = `הצעת מחיר לאישור: ${url}`;
  return (
    <div className="share-quote">
      <h3>צריכים אישור ממנהל?</h3>
      <p className="muted" style={{ margin: "0 0 10px" }}>צרו קישור להצעת מחיר עם מחירים נעולים ל-14 יום, ושלחו לאישור. מהקישור אפשר להזמין בלחיצה.</p>
      {state !== "done" ? (
        <>
          <label htmlFor="sq-company">שם החברה (אופציונלי, יופיע בהצעה)</label>
          <input id="sq-company" value={company} onChange={(e) => setCompany(e.target.value)} maxLength={120} />
          <button type="button" className="btn secondary block" style={{ marginTop: 10 }} onClick={create} disabled={state === "busy"}>{state === "busy" ? "יוצר…" : "יצירת קישור להצעה"}</button>
          {err && <p className="error" role="alert">{err}</p>}
        </>
      ) : (
        <div className="share-done" role="status">
          <input readOnly value={url} dir="ltr" aria-label="קישור להצעת המחיר" onFocus={(e) => e.currentTarget.select()} />
          <div className="share-actions">
            <button type="button" className="btn small" onClick={() => { navigator.clipboard?.writeText(url).then(() => setCopied(true)).catch(() => {}); }}>{copied ? "הועתק ✓" : "העתקה"}</button>
            <a className="btn small secondary" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">וואטסאפ</a>
            <a className="btn small secondary" href={`mailto:?subject=${encodeURIComponent("הצעת מחיר לאישור")}&body=${encodeURIComponent(msg)}`}>אימייל</a>
            <a className="btn small secondary" href={url} target="_blank" rel="noopener noreferrer">צפייה</a>
          </div>
        </div>
      )}
    </div>
  );
}
