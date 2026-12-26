/** לתמונות הדוגמה שמגיעות עם האתר יש גם תקריב. תמונות שהועלו בניהול מוצגות כמו שהן. */
export function detailImage(url: string): string | null {
  return /^\/images\/products\/[a-z-]+\.webp$/.test(url) && !url.endsWith("-detail.webp") ? url.replace(/\.webp$/, "-detail.webp") : null;
}

/** גרסה קטנה לטלפון, רק לתמונות שמגיעות עם האתר */
export function cardSrcSet(url: string): string | undefined {
  return /^\/images\/products\/[a-z-]+\.webp$/.test(url) ? `${url.replace(/\.webp$/, "-480.webp")} 480w, ${url} 1000w` : undefined;
}
