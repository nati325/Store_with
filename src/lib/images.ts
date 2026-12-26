/** לתמונות הדוגמה שמגיעות עם האתר יש גם תקריב. תמונות שהועלו בניהול מוצגות כמו שהן. */
export function detailImage(url: string): string | null {
  return /^\/images\/products\/[a-z-]+\.webp$/.test(url) && !url.endsWith("-detail.webp") ? url.replace(/\.webp$/, "-detail.webp") : null;
}
