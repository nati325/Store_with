import Link from "next/link";
import { db } from "@/lib/db";
import ProductArt from "@/components/ProductArt";
import { site } from "@/lib/site";

export const metadata = { title: "אודות", description: "תכשיטים פשוטים לגבר מחומרים טבעיים: אבן, עץ, עור וחבל." };
export const dynamic = "force-dynamic";

export default async function About() {
  const picks = await db.product.findMany({ where: { active: true, slug: { in: ["lava-cord-necklace", "braided-leather", "steel-ring"] } } });
  return (
    <>
      <section className="page-hero" aria-labelledby="about-h">
        <div className="wrap narrow center">
          <p className="kicker" lang="en" dir="ltr">ABOUT</p>
          <h1 id="about-h">אודות {site.name}</h1>
          <p className="lead">תכשיטים פשוטים לגבר מחומרים טבעיים. לגבר שרוצה משהו קטן ואמיתי, לא משהו שצועק.</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap story">
          <div className="story-copy">
            <h2>הסיפור שלנו</h2>
            {/* להשלמה: הסיפור האמיתי של העסק */}
            <p>התחלנו מצמיד אחד מאבן לבה שלא הורדנו מהיד. רצינו עוד תכשיטים כאלה: פשוטים, שקטים ומחומרים שמרגישים אמיתיים, בלי שרשראות כבדות ובלי ברק.</p>
            <ul className="values">
              <li><b>טבעי.</b> אבנים, עץ, עור וחבל, כמו שהם.</li>
              <li><b>מינימליסטי.</b> כמה חרוזים על חוט, צמיד אחד, טבעת אחת.</li>
              <li><b>אישי.</b> כל חרוז שונה, וכל תכשיט מקבל את האופי של מי שעונד אותו.</li>
            </ul>
            <Link className="btn" href="/shop">לכל התכשיטים</Link>
          </div>
          <div className="story-media">
            {picks.map((p) => (<Link key={p.id} href={`/products/${p.slug}`} aria-label={p.name}><ProductArt imageUrl={p.imageUrl} compact /></Link>))}
          </div>
        </div>
      </section>
    </>
  );
}
