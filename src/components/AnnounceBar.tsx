"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export type Note = { text: string; href?: string; promo?: boolean };
const KEY = "shoresh-bar-paused";

/** פס ההטבות: מתחלף בדהייה, עם השהיה. עם הפחתת תנועה מתחיל מושהה. */
export default function AnnounceBar({ notes }: { notes: Note[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(true);
  const [say, setSay] = useState(false); // קורא מסך שומע רק החלפה שהמשתמש ביקש
  const ref = useRef<HTMLElement>(null);
  const many = notes.length > 1;

  useEffect(() => {
    let saved = null;
    try { saved = sessionStorage.getItem(KEY); } catch {}
    setPaused(saved ? saved === "1" : matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!many || paused) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible" || ref.current?.matches(":hover, :focus-within") || document.querySelector("dialog[open]")) return;
      setSay(false); setI((n) => (n + 1) % notes.length);
    }, 6000);
    return () => clearInterval(t);
  }, [many, paused, notes.length]);

  const toggle = () => { setPaused(!paused); try { sessionStorage.setItem(KEY, paused ? "0" : "1"); } catch {} };
  const shown = i % notes.length;
  return (
    <section ref={ref} className="announce" aria-label="הטבות ומידע">
      {many && <button type="button" aria-label="ההודעה הבאה" onClick={() => { setSay(true); setI((shown + 1) % notes.length); }}><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M8 2 4 6l4 4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg></button>}
      <div className="announce-notes" aria-live={say ? "polite" : "off"}>
        {notes.map((n, k) => (
          <span key={n.text} className={k === shown ? "on" : undefined}>
            {n.promo ? <button type="button" onClick={() => dispatchEvent(new Event("open-promo"))}>{n.text}</button> : n.href ? <Link href={n.href}>{n.text}</Link> : n.text}
          </span>
        ))}
      </div>
      {many && <button type="button" aria-label={paused ? "הפעלת ההודעות" : "השהיית ההודעות"} onClick={toggle}><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">{paused ? <path d="M3 2l7 4-7 4z" fill="currentColor" /> : <path d="M3.5 2v8M8.5 2v8" stroke="currentColor" strokeWidth="1.6" />}</svg></button>}
    </section>
  );
}
