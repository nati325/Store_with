"use client";
import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";

/** הרשמה או התחברות: Google (כשמוגדר), או אימייל וסיסמה. */
export default function AuthForm({ google, consent, onDone }: { google: boolean; consent: string; onDone?: () => void }) {
  const [mode, setMode] = useState<"register" | "login">("register");
  const [err, setErr] = useState(""); const [errField, setErrField] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const path = usePathname();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setErrField(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: f.get("email"), password: f.get("password"), consent: f.get("consent") === "on", website: f.get("website") }) });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { dispatchEvent(new Event("auth-changed")); router.refresh(); onDone?.(); }
      else { setErr(j.error ?? "שגיאה. נסו שוב."); setErrField(j.field ?? ""); if (j.exists) setMode("login"); }
    } catch { setErr("אין חיבור לאינטרנט. נסו שוב."); }
    setBusy(false);
  }
  const bad = (name: string) => ({ "aria-invalid": errField === name || undefined, "aria-describedby": err ? "auth-err" : undefined });

  return (
    <div className="auth">
      {google && <><a className="btn secondary block auth-google" href={`/api/auth/google?back=${encodeURIComponent(path)}`}>המשך עם Google</a><p className="auth-or">או</p></>}
      <form onSubmit={submit} noValidate>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
        <label htmlFor="auth-email">אימייל</label>
        <input id="auth-email" name="email" type="email" autoComplete="email" required {...bad("email")} />
        <label htmlFor="auth-password">{mode === "register" ? "סיסמה (8 תווים לפחות)" : "סיסמה"}</label>
        <input id="auth-password" name="password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} required {...bad("password")} />
        {mode === "register" && <label className="check-row"><input type="checkbox" name="consent" /> <span>{consent} (לא חובה)</span></label>}
        {err && <p id="auth-err" className="error" role="alert">{err}</p>}
        <button className="btn block" disabled={busy}>{busy ? "רגע…" : mode === "register" ? "הרשמה" : "התחברות"}</button>
      </form>
      <button type="button" className="linkbtn auth-switch" onClick={() => { setMode(mode === "register" ? "login" : "register"); setErr(""); setErrField(""); }}>
        {mode === "register" ? "כבר נרשמתם? התחברות" : "עדיין אין חשבון? הרשמה"}
      </button>
    </div>
  );
}
