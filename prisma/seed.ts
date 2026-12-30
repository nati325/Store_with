import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

// מוצרי דוגמה. המחירים זמניים (באגורות, כולל מע״מ).
const NECK = "45,50,55", WRIST = "S,M,L", CARE = "להוריד לפני מקלחת, ים ובריכה. לנגב במטלית יבשה.";
const products = [
  { slug: "lava-cord-necklace", name: "שרשרת חבל עם שלושה חרוזי לבה", category: "שרשראות", price: 12900, material: "חבל שעווה, אבן לבה", sizeKind: "necklace", sizes: NECK, featured: true, tags: "gift", description: "חבל שעווה כהה ושלושה חרוזי לבה שחורים במרכז. פשוטה, שקטה, ומתאימה לחולצה פתוחה או לטישרט." },
  { slug: "wood-leather-necklace", name: "שרשרת עור עם חרוזי עץ", category: "שרשראות", price: 11900, material: "עור, חרוזי עץ טבעי", sizeKind: "necklace", sizes: NECK, featured: false, tags: "", description: "חוט עור דק עם כמה חרוזי עץ חמים. נראית טוב יותר ככל שעונדים אותה." },
  { slug: "lava-bracelet", name: "צמיד אבן לבה שחורה", category: "צמידי חרוזים", price: 9900, material: "אבן לבה 8 מ״מ, חוט אלסטי", sizeKind: "bracelet", sizes: WRIST, featured: true, tags: "", description: "חרוזי לבה מט עם מרקם נקבובי טבעי. הצמיד הכי בסיסי, והכי קשה להוריד." },
  { slug: "tigereye-bracelet", name: "צמיד עין הנמר", category: "צמידי חרוזים", price: 11900, material: "עין הנמר 8 מ״מ, חוט אלסטי", sizeKind: "bracelet", sizes: WRIST, featured: true, tags: "gift", description: "גוונים של חום ודבש עם פסים שזזים באור. כל צמיד קצת שונה." },
  { slug: "wood-bracelet", name: "צמיד חרוזי עץ", category: "צמידי חרוזים", price: 7900, compareAtPrice: 8900, material: "עץ טבעי 8 מ״מ, חוט אלסטי", sizeKind: "bracelet", sizes: WRIST, featured: false, tags: "", description: "חרוזי עץ קלים וחמים. נוח ליום-יום, ומשתלב עם שעון." },
  { slug: "onyx-bracelet", name: "צמיד אוניקס מט", category: "צמידי חרוזים", price: 10900, material: "אוניקס מט 8 מ״מ, חוט אלסטי", sizeKind: "bracelet", sizes: WRIST, featured: false, tags: "", description: "שחור עמוק בגימור מט. נקי ומינימליסטי." },
  { slug: "braided-leather", name: "צמיד עור קלוע חום", category: "צמידי עור וחבל", price: 8900, material: "עור, סוגר פלדת אל-חלד", sizeKind: "bracelet", sizes: WRIST, featured: true, tags: "gift", description: "עור קלוע בגוון חום טבעי וסוגר פלדה מוברשת." },
  { slug: "waxed-rope", name: "צמיד חבל שעווה", category: "צמידי עור וחבל", price: 5900, material: "חבל שעווה, קשר מתכוונן", sizeKind: "", sizes: "", featured: false, tags: "", description: "חבל שעווה בגוון חול עם קשר נשלף, מתאים לכל מידה." },
  { slug: "river-stone-pendant", name: "תליון אבן נהר", category: "תליונים וטבעות", price: 13900, material: "אבן טבעית, חוט עור", sizeKind: "necklace", sizes: "50,55", featured: false, tags: "gift", description: "אבן נהר שטוחה וחלקה על חוט עור. כל אבן ייחודית בצורה ובגוון." },
  { slug: "steel-ring", name: "טבעת פלדה מוברשת", category: "תליונים וטבעות", price: 14900, material: "פלדת אל-חלד מוברשת", sizeKind: "ring", sizes: "58,60,62,64,66", featured: false, tags: "", description: "טבעת פלדה שטוחה בגימור מוברש. לא מבריקה, לא בולטת, לא משחירה." },
  { slug: "coconut-necklace", name: "שרשרת קוקוס", category: "שרשראות", price: 11900, material: "דיסקיות קוקוס בחום, שחור ולבן", sizeKind: "necklace", sizes: NECK, featured: true, tags: "gift", description: "דיסקיות דקות בגווני עץ, עם טבעות בשחור ולבן. קלה על הצוואר ומוסיפה צבע לחולצה בהירה." },
  { slug: "tube-bracelet", name: "צמיד גלילים שחור", category: "צמידי חרוזים", price: 12900, material: "חרוזי אבן מט, טבעת פלדה בגוון נחושת, חוט אלסטי", sizeKind: "bracelet", sizes: WRIST, featured: false, tags: "", description: "גלילים שחורים מט, כדורים כהים ביניהם וטבעת אחת בגוון נחושת. נקי, עם פרט אחד שתופס את העין." },
  { slug: "coconut-set-dark", name: "שרשרת וצמיד חום כהה", category: "שרשראות", price: 16900, material: "דיסקיות קוקוס כהות ואבנים בגוון טורקיז", sizeKind: "necklace", sizes: NECK, featured: false, tags: "gift", description: "דיסקיות קוקוס בחום כהה עם נגיעות טורקיז. שרשרת וצמיד תואם. המידה היא אורך השרשרת." },
  { slug: "coconut-set-white", name: "שרשרת וצמיד בגוון שמנת", category: "שרשראות", price: 16900, material: "דיסקיות בגוון שמנת ואבנים בגוון טורקיז", sizeKind: "necklace", sizes: NECK, featured: false, tags: "gift", description: "דיסקיות בהירות בגוון שמנת עם נגיעות טורקיז. שרשרת וצמיד תואם. המידה היא אורך השרשרת." },
  { slug: "coconut-set-tan", name: "שרשרת וצמיד חום בהיר", category: "שרשראות", price: 16900, material: "דיסקיות קוקוס ואבנים בגוון טורקיז", sizeKind: "necklace", sizes: NECK, featured: false, tags: "gift", description: "דיסקיות קוקוס בחום בהיר, עם טורקיז ושמנת. שרשרת וצמיד תואם. המידה היא אורך השרשרת." },
  { slug: "coconut-sun-white", name: "שרשרת שמש, דיסקיות בהירות", category: "שרשראות", price: 13900, material: "דיסקיות בגוון שמנת וחום, תליון מתכת בצורת שמש", sizeKind: "necklace", sizes: NECK, featured: false, tags: "gift", description: "דיסקיות בהירות עם תליון שמש בגוון כסוף." },
  { slug: "coconut-sun-dark", name: "שרשרת שמש, חרוזים כהים", category: "שרשראות", price: 13900, material: "חרוזים בחום כהה ולבן, תליון מתכת בצורת שמש", sizeKind: "necklace", sizes: NECK, featured: false, tags: "gift", description: "חרוזים בחום כהה עם תליון שמש בגוון כסוף." },
  { slug: "green-stone-necklace", name: "שרשרת אבנים ירוקות ושחורות", category: "שרשראות", price: 15900, material: "אבנים בגוון ירוק ושחור, חוליות מתכת בגוון כסוף", sizeKind: "necklace", sizes: NECK, featured: false, tags: "gift", description: "אבנים ירוקות ושחורות עם חוליות מתכת קטנות." },
  { slug: "coconut-black-tan", name: "שרשרת קוקוס שחור ודבש", category: "שרשראות", price: 11900, material: "דיסקיות קוקוס וגלילים שחורים", sizeKind: "necklace", sizes: NECK, featured: false, tags: "gift", description: "דיסקיות בגוון דבש וגלילים שחורים." },
  { slug: "grey-turquoise-necklace", name: "שרשרת אפורה עם טורקיז", category: "שרשראות", price: 15900, material: "חרוזים בגוון מתכת אפורה ואבנים בגוון טורקיז", sizeKind: "necklace", sizes: NECK, featured: false, tags: "gift", description: "חרוזים אפורים קטנים עם שלוש אבנים בגוון טורקיז." },
  { slug: "coconut-stripes-necklace", name: "שרשרת קוקוס בפסים", category: "שרשראות", price: 11900, material: "דיסקיות קוקוס בגוון שמנת, חום ושחור, סוגר מתכת", sizeKind: "necklace", sizes: NECK, featured: false, tags: "gift", description: "פסים של שמנת, חום ושחור, עם שרשרת הארכה." },
];

async function main() {
  for (const p of products) {
    const data = { ...p, compareAtPrice: p.compareAtPrice ?? 0, care: CARE, imageUrl: `/images/products/${p.slug}.webp` };
    await db.product.upsert({ where: { slug: p.slug }, update: data, create: data });
  }
  if (!(await db.collection.findUnique({ where: { slug: "gift-for-dad" } }))) {
    await db.collection.create({ data: { slug: "gift-for-dad", title: "מתנה לאבא", intro: "מתנות שאבא באמת יענוד", tag: "gift" } });
  }
  console.log("seeded", products.length, "products");
}
main().finally(() => db.$disconnect());
