/** משאיר את Tab ו-Shift+Tab בתוך החלון הפתוח. */
export function trapTab(e: KeyboardEvent, box: HTMLElement | null) {
  if (e.key !== "Tab" || !box) return;
  const items = [...box.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, select, textarea")].filter((el) => el.offsetParent !== null);
  const first = items[0], last = items[items.length - 1];
  if (!first) return;
  const inside = box.contains(document.activeElement);
  if (e.shiftKey && (!inside || document.activeElement === first)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (!inside || document.activeElement === last)) { e.preventDefault(); first.focus(); }
}
