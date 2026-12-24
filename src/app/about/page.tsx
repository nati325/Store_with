import Link from "next/link";
import Collage from "@/components/Collage";
import { site } from "@/lib/site";

export const metadata = { title: "אודות", description: "תכשיטים פשוטים לגבר מחומרים טבעיים: אבן, עץ, עור וחבל." };

export default function About() {
  return (
    <>
      <section className="hero hero-short" aria-labelledby="about-h">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-img" src="/images/story-leather.webp" alt="" />
        <div className="hero-text">
          <h1 id="about-h">אודות</h1>
          <p className="lead">{site.name} מכינה תכשיטים פשוטים לגבר מחומרים טבעיים, לגבר שרוצה משהו קטן ואמיתי, לא משהו שצועק.</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap overlap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="overlap-img" src="/images/story-wood.webp" alt="שרשרת עור עם חרוזי עץ על משטח עץ" loading="lazy" />
          <div className="overlap-card">
            <p className="eyebrow">{site.name} · תכשיטים לגבר</p>
            <h2>הסיפור שלנו</h2>
            {/* להשלמה: הסיפור האמיתי של העסק */}
            <p>התחלנו מצמיד אחד מאבן לבה שלא הורדנו מהיד. רצינו עוד תכשיטים כאלה: פשוטים, שקטים ומחומרים שמרגישים אמיתיים, בלי שרשראות כבדות ובלי ברק. ככה נולדה {site.name}.</p>
          </div>
        </div>
      </section>
      <section className="section manifesto" aria-labelledby="man-h">
        <div className="wrap narrow">
          <p className="eyebrow">פשטות · חומר · אופי</p>
          <h2 id="man-h">תכשיטי גברים, בגרסה הטבעית.</h2>
          <ul className="bullets">
            <li>בהשראת הטבע: אבנים, עץ, עור וחבל, כמו שהם.</li>
            <li>מינימליסטי: כמה חרוזים על חוט, צמיד אחד, טבעת אחת.</li>
            <li>אישי: כל חרוז שונה, וכל תכשיט מקבל את האופי של מי שעונד אותו.</li>
          </ul>
          <p style={{ marginTop: 28 }}><Link className="btn" href="/shop">לכל התכשיטים</Link></p>
        </div>
        <div className="wrap"><Collage /></div>
      </section>
    </>
  );
}
