import ProductArt from "./ProductArt";
import { detailImage } from "@/lib/images";

export default function ProductGallery({ imageUrl, name, extra = [] }: { imageUrl: string; name: string; extra?: string[] }) {
  const images = [...new Set([imageUrl, detailImage(imageUrl) ?? "", ...extra].filter(Boolean))];
  // תמונות הדוגמה שמגיעות עם האתר הן הדמיות; תמונות שהועלו בניהול מוצגות בלי ההערה
  const note = imageUrl.startsWith("/images/products/") ? <p className="render-note">תמונה להדמיה בלבד</p> : null;
  if (images.length < 2) return <>{note}<div className="gallery"><ProductArt imageUrl={images[0]} alt={images[0] ? name : ""} /></div></>;
  return (
    <>
      {note}
      <div className="gallery two" role="group" aria-label={`תמונות של ${name}`} tabIndex={0}>
        {images.map((u, i) => (<ProductArt key={u} imageUrl={u} alt={i ? `${name}, תמונה ${i + 1}` : name} />))}
      </div>
      <p className="swipe-hint" aria-hidden="true">החליקו לתמונות נוספות ←</p>
    </>
  );
}
