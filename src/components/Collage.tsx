/** קולאז' תמונות בסגנון מגזין. התמונות דקורטיביות. */
export default function Collage() {
  return (
    <div className="collage" aria-hidden="true">
      {/* eslint-disable @next/next/no-img-element */}
      <img className="c1" src="/images/story-lava.webp" alt="" loading="lazy" />
      <img className="c2" src="/images/story-wood.webp" alt="" loading="lazy" />
      <img className="c3" src="/images/story-leather.webp" alt="" loading="lazy" />
      <img className="c4" src="/images/hero.webp" alt="" loading="lazy" />
    </div>
  );
}
