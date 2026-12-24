export const CATEGORIES = [
  { slug: "necklaces", name: "שרשראות", blurb: "חוט עור או חבל עם כמה חרוזים" },
  { slug: "bead-bracelets", name: "צמידי חרוזים", blurb: "אבן לבה, עין הנמר, עץ ואוניקס" },
  { slug: "leather-rope", name: "צמידי עור וחבל", blurb: "עור קלוע וחבל שעווה" },
  { slug: "pendants-rings", name: "תליונים וטבעות", blurb: "אבן, פלדה ועץ" },
] as const;
export const categoryBySlug = (s?: string) => CATEGORIES.find((c) => c.slug === s);
export const categorySlug = (name: string) => CATEGORIES.find((c) => c.name === name)?.slug ?? "";
