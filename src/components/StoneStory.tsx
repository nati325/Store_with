"use client";
import { useEffect, useRef } from "react";

/**
 * "מהאבן לצמיד": שלוש תמונות שמתחלפות תוך כדי גלילה רגילה (בלי לחטוף אותה).
 * בלי JavaScript או עם הפחתת תנועה מוצגת רק התמונה של הצמיד השלם.
 */
export default function StoneStory({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const imgs = Array.from(el.querySelectorAll<HTMLImageElement>(".stone-frame img"));
    let raf = 0;
    const draw = () => {
      raf = 0;
      if (!motion.matches || innerHeight < 600) return imgs.forEach((i) => { i.style.opacity = ""; i.style.transform = ""; });
      const r = el.getBoundingClientRect(), run = r.height - (el.firstElementChild as HTMLElement).offsetHeight;
      const p = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 1;
      const x = p * 2.4; // 0..1 אל התמונה השנייה, 1..2 אל השלישית, והשאר עצירה על הצמיד השלם
      imgs.forEach((img, i) => {
        img.style.opacity = String(Math.min(1, Math.max(0, (x - i + 0.7) / 0.4)));
        // כל תמונה מתחילה קרוב ומתרחקת
        img.style.transform = `scale(${1 + 0.14 * Math.min(1, Math.max(0, (i + 1 - x) / 1.4))})`;
      });
    };
    const on = () => { raf ||= requestAnimationFrame(draw); };
    draw();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    motion.addEventListener("change", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); motion.removeEventListener("change", on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <section ref={ref} className="stone" aria-labelledby="story-h">
      <div className="stone-stick">
        <div className="stone-frame">
          {[1, 2, 3].map((n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={n} src={`/images/story/tigereye-${n}.webp`} alt={n === 3 ? "צמיד עין הנמר על אבן כהה" : ""} width={960} height={960} loading="lazy" />
          ))}
        </div>
        {children}
      </div>
    </section>
  );
}
