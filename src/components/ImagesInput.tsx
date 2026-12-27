"use client";
import { useState } from "react";

const MAX_SIDE = 1600;

async function shrink(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch { return file; }
}

/** בחירת כמה תמונות; מקטין אותן לפני השליחה כדי שגם צילום מהטלפון יעלה. */
export default function ImagesInput() {
  const [msg, setMsg] = useState("");
  async function change(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    if (!input.files?.length) return setMsg("");
    input.setCustomValidity("רגע, מכינים את התמונות"); setMsg("מכינים את התמונות…");
    const files = await Promise.all(Array.from(input.files).map(shrink));
    const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); input.files = dt.files;
    input.setCustomValidity("");
    const size = files.reduce((n, f) => n + f.size, 0);
    setMsg(size > 3.8e6 ? "יותר מדי תמונות בבת אחת. העלו חלק, שמרו, והוסיפו את השאר." : `${files.length} תמונות מוכנות. לוחצים על שמירה כדי להעלות.`);
    if (size > 3.8e6) input.value = "";
  }
  return (
    <>
      <label htmlFor="images">הוספת תמונות (אפשר לבחור כמה, עד 8 למוצר)</label>
      <input id="images" name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={change} />
      <p className="muted small" role="status">{msg}</p>
    </>
  );
}
