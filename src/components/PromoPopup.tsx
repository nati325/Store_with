"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AuthForm from "./AuthForm";
import { usePathname } from "next/navigation";

const KEY = "shoresh-promo";
const DELAY = 10; // שניות שבהן הדף גלוי
const SHOW_ON = /^\/($|shop|collections\/|products\/)/;
let waited = 0; // נספר לאורך כל הגלישה, גם אחרי מעבר בין דפים

const hidden = () => {
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); return !!s && Date.now() - s.t < 30 * 86400000; } catch { return false; }
};
const remember = () => { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now() })); } catch {} };

export default function PromoPopup({ percent, bundle, signedIn, google, consent }: { percent: number; bundle: boolean; signedIn: boolean; google: boolean; consent: string }) {
  const path = usePathname();
  const [open, setOpen] = useState<"" | "auto" | "asked">("");
  const [done, setDone] = useState<number | null>(null); // אחוז ההנחה שמגיע לחשבון שנכנס
  const [expanded, setExpanded] = useState(false); // בטלפון מתחילים קטן, והטופס נפתח בלחיצה
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const ask = () => setOpen("asked");
    addEventListener("open-promo", ask);
    return () => removeEventListener("open-promo", ask);
  }, []);
  useEffect(() => {
    if (!SHOW_ON.test(path)) { setOpen((o) => (o === "auto" ? "" : o)); return; }
    if (signedIn) return; // אחרי הרשמה החלון נשאר עם הודעת ההצלחה
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (hidden()) return clearInterval(t);
      if (++waited < DELAY) return;
      // לא קופצים מעל חלון פתוח, תפריט, באמצע הקלדה
      if (document.querySelector("dialog[open], .drawer.open") || document.activeElement?.matches("input, textarea, select")) return;
      clearInterval(t);
      setOpen("auto");
    }, 1000);
    return () => clearInterval(t);
  }, [path, signedIn]);

  useEffect(() => {
    const d = ref.current;
    if (!open || !d || d.open) return;
    const before = document.activeElement as HTMLElement | null;
    if (matchMedia("(min-width: 761px)").matches) { d.showModal(); d.querySelector<HTMLElement>("#promo-h")?.focus(); }
    else {
      // בטלפון: גיליון תחתון שלא חוסם את הדף, ובפתיחה אוטומטית לא לוקח את הפוקוס
      d.show();
      if (open === "auto") { (document.activeElement as HTMLElement | null)?.blur(); before?.focus({ preventScroll: true }); }
    }
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]:not(.promo), .drawer.open")) close(); };
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("keydown", esc); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function close() {
    remember();
    ref.current?.close();
    setOpen("");
  }

  if (!open) return null;
  return (
    <dialog ref={ref} className="promo" aria-labelledby="promo-h" onCancel={(e) => { e.preventDefault(); close(); }}>
      <button type="button" className="promo-x" aria-label="סגירה" onClick={close}>✕</button>
      {done !== null ? (
        <div role="status">
          <h2 id="promo-h">התחברתם</h2>
          <p>{done ? `${done}% הנחה על ההזמנה הראשונה יופיעו בסל אוטומטית${bundle ? " (בלי כפל מבצעים)" : ""}.` : "הנחת ההרשמה ניתנת להזמנה הראשונה בלבד, ולכן היא לא חלה על החשבון הזה."}</p>
          <button type="button" className="btn block" onClick={close} autoFocus>להמשיך לקנות</button>
        </div>
      ) : (
        <>
          <h2 id="promo-h" tabIndex={-1}>{percent}% הנחה על ההזמנה הראשונה</h2>
          <p>נרשמים, וההנחה מחכה בסל.</p>
          {!expanded && <button type="button" className="btn block promo-open" onClick={() => setExpanded(true)}>להרשמה</button>}
          <div className={expanded ? "promo-form" : "promo-form closed"}><AuthForm google={google} consent={consent} onDone={() => { fetch("/api/auth/me").then((r) => r.json()).then((me) => setDone(Number(me.percent) || 0)).catch(() => setDone(0)); }} /></div>
          <p className="promo-terms">ההנחה על המוצרים (לא על המשלוח), להזמנה ראשונה{bundle && ", בלי כפל מבצעים"}. <Link href="/privacy" className="ul" onClick={close}>פרטיות</Link></p>
          <button type="button" className="linkbtn promo-later" onClick={close}>לא עכשיו</button>
        </>
      )}
    </dialog>
  );
}
