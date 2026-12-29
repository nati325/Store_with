import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { flash } from "@/lib/flash";
import { HERO_MAX_BYTES, HERO_MAX_SIDE, HOME_DEFAULTS, HOME_LIMITS, jpegSize } from "@/lib/home";
import HeroImageInput from "@/components/HeroImageInput";
import SubmitButton from "@/components/SubmitButton";
import ConfirmButton from "@/components/ConfirmButton";

export const dynamic = "force-dynamic";

async function saveHome(fd: FormData) {
  "use server";
  await requireAdmin();
  const s = (k: keyof typeof HOME_LIMITS) => String(fd.get(k) ?? "").replace(/\u0000/g, "").trim().slice(0, HOME_LIMITS[k]);
  const data: { title: string; subtitle: string; alt: string; image?: Buffer; imagePhone?: Buffer } = { title: s("title"), subtitle: s("subtitle"), alt: s("alt") };
  const file = fd.get("image");
  if (file instanceof File && file.size > 0) {
    const buf = Buffer.from(await file.arrayBuffer());
    const size = jpegSize(buf);
    if (!size || buf.length > HERO_MAX_BYTES || Math.max(size.width, size.height) > HERO_MAX_SIDE) redirect("/admin/home?error=" + encodeURIComponent("התמונה לא תקינה או גדולה מדי. בחרו קובץ JPG, PNG או WebP עד 8MB"));
    data.image = buf;
    try { data.imagePhone = await sharp(buf).resize({ width: 750, withoutEnlargement: true }).jpeg({ quality: 65 }).toBuffer(); }
    catch { redirect("/admin/home?error=" + encodeURIComponent("לא הצלחנו לקרוא את התמונה. נסו קובץ אחר")); }
  }
  await db.homeContent.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
  flash();
  revalidatePath("/"); redirect("/admin/home");
}
async function resetHome() {
  "use server";
  await requireAdmin();
  await db.homeContent.deleteMany({ where: { id: 1 } });
  flash("דף הבית חזר לברירת המחדל");
  revalidatePath("/"); redirect("/admin/home");
}

export default async function HomeAdmin({ searchParams }: { searchParams: { error?: string } }) {
  await requireAdmin();
  const c = await db.homeContent.findUnique({ where: { id: 1 } });
  return (
    <>
      <h1>דף הבית</h1>
      <p className="muted">שדה ריק מציג את ברירת המחדל.</p>
      {searchParams.error && <p className="error" role="alert">{searchParams.error}</p>}
      <form action={saveHome} className="panel admin-form" key={c?.updatedAt.getTime() ?? 0}>
        <label htmlFor="title">כותרת ראשית (עד {HOME_LIMITS.title} תווים)</label><input id="title" name="title" maxLength={HOME_LIMITS.title} defaultValue={c?.title} placeholder={HOME_DEFAULTS.title} />
        <label htmlFor="subtitle">משפט משנה (עד {HOME_LIMITS.subtitle} תווים)</label><textarea id="subtitle" name="subtitle" rows={2} maxLength={HOME_LIMITS.subtitle} defaultValue={c?.subtitle} placeholder={HOME_DEFAULTS.subtitle} />
        <HeroImageInput />
        {c?.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="hero-preview" src={`/api/home-image?v=${c.updatedAt.getTime()}`} alt="תמונת הפתיחה הנוכחית" />
        )}
        <label htmlFor="alt">תיאור התמונה לקוראי מסך (עד {HOME_LIMITS.alt} תווים)</label><input id="alt" name="alt" maxLength={HOME_LIMITS.alt} defaultValue={c?.alt} />
        <p style={{ marginTop: 16 }}><SubmitButton className="btn">שמירה</SubmitButton></p>
      </form>
      {c && (
        <form action={resetHome} style={{ marginTop: 16 }}>
          <ConfirmButton message="לשחזר את הכותרת, משפט המשנה, התמונה והתיאור לברירת המחדל?">שחזור לברירת מחדל</ConfirmButton>
        </form>
      )}
    </>
  );
}
