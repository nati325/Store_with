"use client";
import { useEffect, useState } from "react";
import ProductArt from "./ProductArt";
import { cardSrcSet, detailImage } from "@/lib/images";

/** בטלפון: תמונות בהחלקה. במחשב: תמונה ראשית ושורת תמונות קטנות. children (תצוגת הסיבוב) יושב מיד אחרי התמונה. */
export default function ProductGallery({ imageUrl, name, extra = [], children }: { imageUrl: string; name: string; extra?: string[]; children?: React.ReactNode }) {
  const images = [...new Set([imageUrl, detailImage(imageUrl) ?? "", ...extra].filter(Boolean))];
  const [active, setActive] = useState(0);
  // רק בטלפון הגלריה נגללת, ואז היא צריכה להיות נגישה במקלדת
  const [swipe, setSwipe] = useState(true);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 960px)"), sync = () => setSwipe(m.matches);
    sync(); m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);
  const alt = (i: number) => (i ? `${name}, תמונה ${i + 1}` : name);
  // תמונות הדוגמה שמגיעות עם האתר הן הדמיות; תמונות שהועלו בניהול מוצגות בלי ההערה
  const note = imageUrl.startsWith("/images/products/") ? <p className="render-note">תמונה להדמיה בלבד</p> : null;
  if (images.length < 2) return <><div className="gallery"><ProductArt imageUrl={images[0]} alt={images[0] ? name : ""} /></div>{children}{note}</>;
  return (
    <>
      <div className="gallery two" role="group" aria-label={`תמונות של ${name}`} tabIndex={swipe ? 0 : undefined}>
        {images.map((u, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={u} className={i === active ? "art on" : "art"} src={u} srcSet={cardSrcSet(u)} sizes="(max-width: 960px) 90vw, 560px" alt={alt(i)} loading={i ? "lazy" : undefined} />
        ))}
      </div>
      {children}
      {note}
      <div className="thumbs" role="group" aria-label={`בחירת תמונה של ${name}`}>
        {images.map((u, i) => (
          <button key={u} type="button" aria-label={alt(i)} aria-pressed={i === active} onClick={() => setActive(i)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} srcSet={cardSrcSet(u)} sizes="88px" alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </>
  );
}
