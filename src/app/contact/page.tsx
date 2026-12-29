import Link from "next/link";
import ContactForm from "@/components/ContactForm";
import { site, whatsappLink } from "@/lib/site";

export const metadata = { title: "צור קשר" };
export const dynamic = "force-dynamic";
export default function Contact() {
  const wa = whatsappLink("היי, יש לי שאלה");
  return (
    <div className="wrap page contact-grid">
      <div><ContactForm /></div>
      <aside className="contact-side" aria-label="מידע נוסף">
        {(wa || site.phone || site.email) && (
          <>
            <h2>דברו איתנו</h2>
            <ul>
              {wa && <li><a href={wa} rel="noopener" target="_blank">וואטסאפ</a></li>}
              {site.phone && <li><a href={`tel:${site.phone}`}>{site.phone}</a></li>}
              {site.email && <li><a href={`mailto:${site.email}`}>{site.email}</a></li>}
            </ul>
          </>
        )}
        <h2>לפני שכותבים</h2>
        <ul>
          <li><Link href="/size-guide">איך בוחרים מידה</Link></li>
          <li><Link href="/#faq">משלוחים והחזרות: שאלות נפוצות</Link></li>
          <li><Link href="/terms">תקנון ומדיניות ביטול</Link></li>
        </ul>
        <p className="muted">יש לכם מספר הזמנה? כתבו אותו בהודעה.</p>
      </aside>
    </div>
  );
}
