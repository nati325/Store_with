"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const KEY = "shoresh-promo";
export const COUPON_KEY = "shoresh-coupon";
const DELAY = 10; // שניות שבהן הדף גלוי
const SHOW_ON = /^\/($|shop|collections\/|products\/)/;
let waited = 0; // נספר לאורך כל הגלישה, גם אחרי מעבר בין דפים

const hidden = () => {
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); return !!s && (s.joined || Date.now() - s.t < 30 * 86400000); } catch { return false; }
};
const remember = (joined: boolean) => {
  try { const was = JSON.parse(localStorage.getItem(KEY) || "null")?.joined; localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), joined: joined || !!was })); } catch {}
};

type Done = { code: string; percent: number; until: string };

export default function PromoPopup({ percent, days, consent, bundle }: { percent: number; days: number; consent: string; bundle: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState<"" | "auto" | "asked">("");
  const [done, setDone] = useState<Done | null>(null);
  const [err, setErr] = useState(""); const [errField, setErrField] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const ask = () => setOpen("asked");
    addEventListener("open-promo", ask);
    return () => removeEventListener("open-promo", ask);
  }, []);
  useEffect(() => {
    if (!SHOW_ON.test(path)) { setOpen((o) => (o === "auto" ? "" : o)); return; }
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (hidden()) return clearInterval(t);
      if (++waited < DELAY) return;
      // לא קופצים מעל חלון פתוח, תפריט, תצוגת 360 או באמצע הקלדה
      if (document.querySelector("dialog[open], .drawer.open, .viewer.open") || document.activeElement?.matches("input, textarea, select")) return;
      clearInterval(t);
      setOpen("auto");
    }, 1000);
    return () => clearInterval(t);
  }, [path]);

  useEffect(() => {
    const d = ref.current;
    if (!open || !d || d.open) return;
    const before = document.activeElement as HTMLElement | null;
    if (matchMedia("(min-width: 761px)").matches) d.showModal();
    else {
      // בטלפון: גיליון תחתון שלא חוסם את הדף, ובפתיחה אוטומטית לא לוקח את הפוקוס
      d.show();
      if (open === "auto") { (document.activeElement as HTMLElement | null)?.blur(); before?.focus({ preventScroll: true }); }
    }
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]:not(.promo)")) close(); };
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("keydown", esc); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function close() {
    remember(false); // מי שנרשם נשאר רשום
    ref.current?.close();
    setOpen(""); setErr(""); setErrField("");
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setErrField(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: f.get("email"), consent: f.get("consent") === "on", website: f.get("website") }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.code) { setErr(j.error ?? "שגיאה בשליחה. נסו שוב."); setErrField(j.field ?? ""); }
      else { setDone(j); remember(true); try { localStorage.setItem(COUPON_KEY, j.code); } catch {} }
    } catch { setErr("אין חיבור לאינטרנט. נסו שוב."); }
    setBusy(false);
  }

  if (!open) return null;
  return (
    <dialog ref={ref} className="promo" aria-labelledby="promo-h" onCancel={(e) => { e.preventDefault(); close(); }}>
      <button type="button" className="promo-x" aria-label="סגירה" onClick={close}>✕</button>
      {done ? (
        <div role="status">
          <h2 id="promo-h">נרשמתם. הקוד שלכם:</h2>
          <p className="promo-code" dir="ltr">{done.code}</p>
          <p>{done.percent}% הנחה, בתוקף עד {done.until}. הקוד יופיע אוטומטית בסל, בהזמנה עם אותה כתובת אימייל.</p>
          <button type="button" className="btn block" onClick={close} autoFocus>להמשיך לקנות</button>
        </div>
      ) : (
        <>
          <h2 id="promo-h">{percent}% הנחה על ההזמנה הראשונה</h2>
          <p>נרשמים לעדכונים במייל ומקבלים קוד אישי.</p>
          <form onSubmit={submit} noValidate>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
            <label htmlFor="promo-email">אימייל</label>
            <input id="promo-email" name="email" type="email" autoComplete="email" required aria-invalid={errField === "email" || undefined} aria-describedby={err ? "promo-err" : undefined} />
            <label className="check-row"><input type="checkbox" name="consent" aria-invalid={errField === "consent" || undefined} aria-describedby={err ? "promo-err" : undefined} /> <span>{consent}</span></label>
            {err && <p id="promo-err" className="error" role="alert">{err}</p>}
            <button className="btn block" disabled={busy}>{busy ? "שולחים…" : "לקבלת הקוד"}</button>
          </form>
          <p className="promo-terms">ההנחה על המוצרים (לא על המשלוח), חד פעמית, בתוקף {days} ימים{bundle && ", בלי כפל מבצעים"}. <Link href="/privacy" className="ul" onClick={close}>פרטיות</Link></p>
          <button type="button" className="linkbtn promo-later" onClick={close}>לא עכשיו</button>
        </>
      )}
    </dialog>
  );
}
