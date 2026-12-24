export const SIZE_KINDS: Record<string, { label: string; unit: string; hint: string }> = {
  bracelet: { label: "מידת צמיד", unit: "", hint: "מודדים את היקף פרק כף היד ומוסיפים 1-2 ס״מ" },
  necklace: { label: "אורך שרשרת", unit: "ס״מ", hint: "45 ס״מ צמוד לבסיס הצוואר, 50 ס״מ באמצע החזה העליון, 55 ס״מ נמוך יותר" },
  ring: { label: "מידת טבעת", unit: "", hint: "לפי היקף האצבע במילימטרים (מידה אירופאית)" },
};
export const parseSizes = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
export const sizeLabel = (kind: string, v: string) => (v ? `${SIZE_KINDS[kind]?.label ?? "מידה"}: ${v}${SIZE_KINDS[kind]?.unit ? " " + SIZE_KINDS[kind].unit : ""}` : "");
