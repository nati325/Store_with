import { cardSrcSet } from "@/lib/images";
/** תמונת מוצר, או מציין מקום ניטרלי כשאין תמונה. */
export default function ProductArt({ imageUrl, alt = "", compact = false }: { imageUrl?: string; alt?: string; compact?: boolean }) {
  const cls = compact ? "art art-sm" : "art";
  if (imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={cls} src={imageUrl} srcSet={cardSrcSet(imageUrl)} sizes={compact ? "96px" : "(max-width: 960px) 46vw, 560px"} alt={alt} loading={compact ? "lazy" : undefined} />;
  }
  return (
    <svg className={cls} viewBox="0 0 300 300" role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <rect width="300" height="300" fill="#efeae1" />
      <path d="M70 120c40 70 120 70 160 0" fill="none" stroke="#c9c1b3" strokeWidth="2" />
      <circle cx="120" cy="160" r="13" fill="#d6cfc2" /><circle cx="150" cy="168" r="15" fill="#d0c6b5" /><circle cx="180" cy="160" r="13" fill="#d6cfc2" />
    </svg>
  );
}
