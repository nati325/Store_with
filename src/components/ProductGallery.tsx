import ProductArt from "./ProductArt";
import { detailImage } from "@/lib/images";

export default function ProductGallery({ imageUrl, name }: { imageUrl: string; name: string }) {
  const detail = detailImage(imageUrl);
  if (!detail) return <div className="gallery"><ProductArt imageUrl={imageUrl} alt={imageUrl ? name : ""} /></div>;
  return (
    <>
      <div className="gallery two" role="group" aria-label={`תמונות של ${name}`} tabIndex={0}>
        <ProductArt imageUrl={imageUrl} alt={name} />
        <ProductArt imageUrl={detail} alt={`${name}, תקריב`} />
      </div>
      <p className="swipe-hint" aria-hidden="true">החליקו לתקריב ←</p>
    </>
  );
}
