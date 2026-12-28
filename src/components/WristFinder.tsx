"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import Link from "next/link";
import { WRIST_KEY, WRIST_MIN, WRIST_MAX, braceletFor } from "@/lib/wrist";

gsap.registerPlugin(useGSAP);

/** בוחרים היקף פרק יד ורואים מידה, עם צמיד חרוזים שגדל בהתאם */
export default function WristFinder() {
  const [wrist, setWrist] = useState(17.5);
  const { size, length } = braceletFor(wrist)!; // הסליידר מוגבל לטווח
  const root = useRef<HTMLDivElement>(null);
  // רגע אחד של תנועה: החרוזים מתחברים לצמיד כשמגיעים אליו
  // החרוזים מוצגים כרגיל, והאנימציה רק מתווספת כשמגיעים אליהם. אם היא לא רצה, שום דבר לא נעלם.
  useGSAP((_, contextSafe) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !root.current) return;
    const play = contextSafe!(() => gsap.from("circle", { scale: 0, transformOrigin: "50% 50%", duration: 0.5, ease: "power2.out", stagger: 0.028 }));
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.35 });
    io.observe(root.current);
    return () => io.disconnect();
  }, { scope: root });
  useEffect(() => {
    const saved = Number(localStorage.getItem(WRIST_KEY));
    if (braceletFor(saved)) setWrist(saved);
  }, []);
  function change(v: number) {
    setWrist(v);
    localStorage.setItem(WRIST_KEY, String(v));
  }
  const beads = Math.round((length * 10) / 8); // חרוזים של 8 מ״מ
  const r = length * 6.2;
  return (
    <div className="finder" ref={root}>
      <svg className="finder-art" viewBox="-160 -160 320 320" aria-hidden="true">
        <defs>
          <radialGradient id="bead" cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#6d665d" />
            <stop offset=".55" stopColor="#2c2925" />
            <stop offset="1" stopColor="#100f0e" />
          </radialGradient>
        </defs>
        {Array.from({ length: beads }, (_, i) => {
          const a = (i / beads) * Math.PI * 2;
          return <circle key={i} cx={(Math.cos(a) * r).toFixed(1)} cy={(Math.sin(a) * r).toFixed(1)} r={((Math.PI * r) / beads).toFixed(1)} fill="url(#bead)" />;
        })}
        <text textAnchor="middle" y="14" className="finder-size">{size}</text>
      </svg>
      <div className="finder-form">
        <label htmlFor="wrist">היקף פרק היד: <b>{wrist} ס״מ</b></label>
        <input id="wrist" type="range" min={WRIST_MIN} max={WRIST_MAX} step={0.5} value={wrist} onChange={(e) => change(Number(e.target.value))} aria-valuetext={`${wrist} סנטימטר, מידה ${size}`} />
        <div className="finder-scale" aria-hidden="true"><span>15</span><span>16</span><span>17</span><span>18</span><span>19</span><span>20</span></div>
        <p className="finder-result" role="status">המידה שלכם {size}: צמיד באורך {length} ס״מ.</p>
        <p className="muted small">קטן מ-15 או גדול מ-20? <Link href="/contact" className="ul">כתבו לנו</Link></p>
        <Link className="btn" href="/shop?c=bead-bracelets">לצמידי החרוזים</Link>
      </div>
    </div>
  );
}
