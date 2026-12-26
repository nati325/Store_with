import Link from "next/link";
import Trust from "@/components/Trust";
import { site } from "@/lib/site";

export const metadata = { title: "אודות", description: "תכשיטים פשוטים לגבר מחומרים טבעיים: אבן, עץ, עור וחבל." };
export const dynamic = "force-dynamic";

export default function About() {
  return (
    <>
      <section className="page-hero" aria-labelledby="about-h">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/mood/bead-bracelets.webp" alt="" />
        <div className="wrap center">
          <h1 id="about-h">אודות {site.name}</h1>
          <p className="lead">תכשיטים פשוטים לגבר מחומרים טבעיים. משהו קטן ואמיתי, לא משהו שצועק.</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap story">
          <div>
            {/* להשלמה: הסיפור האמיתי של העסק (מי, מתי, איפה מייצרים). לא להוסיף פרטים שלא נכונים. */}
            <h2>מה חשוב לנו</h2>
            <p className="muted">תכשיט לגבר לא צריך להסביר את עצמו. הוא צריך להתאים לטישרט, לעבודה ולסוף שבוע, ולהרגיש טוב על היד.</p>
          </div>
          <ul className="values">
            <li><b>חומרים טבעיים</b>אבנים, עץ, עור וחבל, כמו שהם.</li>
            <li><b>פחות זה יותר</b>כמה חרוזים על חוט, צמיד אחד, טבעת אחת.</li>
            <li><b>כל פריט קצת שונה</b>חומר טבעי לא יוצא פעמיים אותו דבר, וזה חלק מהעניין.</li>
          </ul>
        </div>
        <div className="wrap center about-cta"><Link className="btn" href="/shop">לכל התכשיטים</Link></div>
      </section>
      <div className="trust-band"><div className="wrap"><Trust /></div></div>
    </>
  );
}
