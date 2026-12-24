export const CATEGORIES = [
  { slug: "necklaces", name: "שרשראות", blurb: "חוט עור או חבל עם כמה חרוזים", intro: "שרשראות פשוטות לגבר: חוט עור או חבל שעווה עם כמה חרוזי אבן ועץ. בלי גורמטים, בלי ברק. משהו שעונדים מתחת לחולצה ושוכחים שהוא שם." },
  { slug: "bead-bracelets", name: "צמידי חרוזים", blurb: "אבן לבה, עין הנמר, עץ ואוניקס", intro: "צמידי חרוזים מאבן לבה, עין הנמר, אוניקס ועץ. כל חרוז קצת שונה מהשני, כי ככה זה בטבע." },
  { slug: "leather-rope", name: "צמידי עור וחבל", blurb: "עור קלוע וחבל שעווה", intro: "עור קלוע וחבל שעווה. נוחים, שקטים, ומתאימים ליד שעובדת." },
  { slug: "pendants-rings", name: "תליונים וטבעות", blurb: "אבן, פלדה ועץ", intro: "תליוני אבן על חוט עור וטבעות פלדה מוברשת. פשוטים, בלי קישוטים מיותרים." },
] as const;
export const categoryBySlug = (s?: string) => CATEGORIES.find((c) => c.slug === s);
export const categorySlug = (name: string) => CATEGORIES.find((c) => c.name === name)?.slug ?? "";
