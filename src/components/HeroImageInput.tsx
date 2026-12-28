"use client";
import { useState } from "react";
import { HERO_MAX_BYTES, HERO_MAX_SIDE, HERO_SOURCE_MAX } from "@/lib/home";

/** מקטין ל-JPEG עד 1600px ו-250KB. מוריד איכות, ואם לא מספיק גם גודל. */
async function shrink(file: File): Promise<File> {
  const bmp = await createImageBitmap(file);
  for (let side = HERO_MAX_SIDE; side >= 400; side = Math.round(side * 0.8)) {
    const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    for (const q of [0.85, 0.75, 0.65, 0.55]) {
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
      if (blob && blob.size <= HERO_MAX_BYTES) return new File([blob], "hero.jpg", { type: "image/jpeg" });
    }
  }
  throw new Error("too big");
}

export default function HeroImageInput() {
  const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  async function change(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target, file = input.files?.[0];
    setMsg(""); setErr(""); input.setCustomValidity("");
    if (!file) return;
    const reject = (text: string) => { input.value = ""; input.setCustomValidity(""); setMsg(""); setErr(text); };
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return reject("סוג קובץ לא נתמך. בחרו JPG, PNG או WebP");
    if (file.size > HERO_SOURCE_MAX) return reject("הקובץ גדול מדי (עד 8MB)");
    input.setCustomValidity("רגע, מכינים את התמונה"); setMsg("מכינים את התמונה…");
    try {
      const small = await shrink(file);
      const dt = new DataTransfer(); dt.items.add(small); input.files = dt.files;
      input.setCustomValidity(""); setMsg("התמונה מוכנה. לוחצים על שמירה כדי להעלות.");
    } catch { reject("לא הצלחנו לקרוא את התמונה. נסו קובץ אחר"); }
  }
  return (
    <>
      <label htmlFor="image">תמונת פתיחה (JPG, PNG או WebP, עד 8MB)</label>
      <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={change} />
      <p className="muted small" role="status">{msg}</p>
      {err && <p className="error" role="alert">{err}</p>}
    </>
  );
}
