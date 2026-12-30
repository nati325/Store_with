export const HOME_LIMITS = { title: 60, subtitle: 140, alt: 120 };
export const HOME_DEFAULTS = {
  title: "תכשיטים לגברים מחומרים אמיתיים",
  subtitle: "שרשראות, צמידים, תליונים וטבעות שמתאימים לבוקר, לעבודה ולסוף שבוע.",
  alt: "גבר בחולצה לבנה פתוחה עם שרשרת חרוזים בגווני שמנת, חום וטורקיז",
};
export const CUSTOM_ALT = "תמונת פתיחה של החנות";
export const HERO_MAX_BYTES = 250 * 1024;
export const HERO_MAX_SIDE = 1600;
export const HERO_SOURCE_MAX = 8 * 1024 * 1024;

/** רוחב וגובה מתוך כותרת JPEG, או null אם זה לא JPEG תקין. */
export function jpegSize(b: Uint8Array): { width: number; height: number } | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] };
    i += 2 + ((b[i + 2] << 8) | b[i + 3]);
  }
  return null;
}
