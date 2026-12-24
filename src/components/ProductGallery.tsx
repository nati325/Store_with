import ProductArt from "./ProductArt";

export default function ProductGallery({ imageUrl, name }: { imageUrl: string; name: string }) {
  return <div className="gallery"><ProductArt imageUrl={imageUrl} alt={imageUrl ? name : ""} /></div>;
}
