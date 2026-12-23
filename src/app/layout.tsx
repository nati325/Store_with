import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import { Heebo } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import CartLink from "@/components/CartLink";
import { site, whatsappLink } from "@/lib/site";
import Logo from "@/components/Logo";
import MobileMenu from "@/components/MobileMenu";

const sans = Heebo({ subsets: ["hebrew", "latin"], variable: "--font-sans", weight: ["300", "400", "500", "700"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: `${site.name} | מתנות ומוצרי מותג לחברות`, template: `%s | ${site.name}` },
  description: "הזמנות בכמויות לחברות ולאירועים, עם מחירים יורדים לפי כמות",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#121212",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const wa = whatsappLink("שלום, אשמח לשמוע עוד על הזמנה בכמויות");
  return (
    <html lang="he" dir="rtl" className={sans.variable}>
      <body>
        <CartProvider>
          <a href="#main" className="skip">דילוג לתוכן</a>
          <header className="top">
            <div className="wrap bar">
              <MobileMenu />
              <Link href="/" className="logo" aria-label="דף הבית">
                <Logo />
              </Link>
              <nav className="main-nav" aria-label="ראשי">
                <Link href="/#catalog">קטלוג</Link>
                <Link href="/#bundles">חבילות</Link>
                <Link href="/finder">מצאו מתנה</Link>
                <Link href="/#how">איך זה עובד</Link>
                <Link href="/quote">הצעת מחיר</Link>
              </nav>
              <div className="bar-tools">
                {site.phone && <a className="bar-phone" href={`tel:${site.phone}`} dir="ltr">{site.phone}</a>}
                <Link href="/?focus=search#catalog" className="icon-btn" aria-label="חיפוש">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M20 20l-4.6-4.6" strokeLinecap="round" /></svg>
                </Link>
                <CartLink />
              </div>
            </div>
            <div className="trust-bar" role="note" aria-label="ההתחייבויות שלנו">
              <div className="wrap trust-row">
              <span>אין חיוב עד אישור ההזמנה</span>
              <span>הדמיה עם הלוגו לפני ייצור</span>
              <span>מחיר שקוף לפי כמות</span>
              <span>חשבונית מס לחברה</span>
            </div>
          </div>
          </header>
          <main id="main">{children}</main>
          <footer className="foot">
            <div className="wrap foot-grid">
              <div>
                <div className="logo"><Logo /></div>
                <p className="foot-about">מתנות לעובדים, מוצרי מותג וציוד לאירועים, בכמויות ובמחירי כמות. הזמנה פשוטה, הדמיה לאישור לפני ייצור, וחשבונית לחברה.</p>
              </div>
              <div>
                <h2 className="foot-h">קישורים</h2>
                <nav aria-label="תחתית">
                  <Link href="/#catalog">קטלוג המוצרים</Link>
                  <Link href="/quote">הצעת מחיר</Link>
                  <Link href="/quote?kind=sample">הזמנת דוגמית</Link>
                  <Link href="/#faq">שאלות נפוצות</Link>
                  <Link href="/cart">עגלה</Link>
                </nav>
              </div>
              <div>
                <h2 className="foot-h">יצירת קשר</h2>
                <div className="foot-contact">
                  {site.phone && <a href={`tel:${site.phone}`}>טלפון: <span dir="ltr">{site.phone}</span></a>}
                  {site.email && <a href={`mailto:${site.email}`}>אימייל: {site.email}</a>}
                  {wa && <a href={wa} rel="noopener noreferrer" target="_blank">שיחה בוואטסאפ</a>}
                  <Link href="/quote">טופס פנייה</Link>
                </div>
              </div>
            </div>
            <div className="foot-bottom">
              <div className="wrap">
                <span>© {new Date().getFullYear()} {site.name}</span>
                <nav aria-label="משפטי"><Link href="/terms">תקנון</Link><Link href="/privacy">פרטיות</Link><Link href="/accessibility">הצהרת נגישות</Link></nav>
              </div>
            </div>
          </footer>
          {wa && (
            <aside aria-label="שיחה בוואטסאפ">
            <a className="wa-fab no-print" href={wa} target="_blank" rel="noopener noreferrer" aria-label="שיחה בוואטסאפ">
              <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8s-.4-.1-.6.100-.7.8-.8 1-.3.2-.5.1a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.300-.4.800-1.400.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.200 5.200 5.200 0 0 0 1.100 2.800 11.900 11.900 0 0 0 4.600 4c1.700.7 2.400.8 3.200.7a2.700 2.700 0 0 0 1.800-1.300 2.200 2.200 0 0 0 .2-1.300c-.1-.1-.2-.2-.5-.3z"/></svg>
            </a>
            </aside>
          )}
          {site.plausibleDomain && <Script defer data-domain={site.plausibleDomain} src="https://plausible.io/js/script.js" strategy="afterInteractive" />}
        </CartProvider>
      </body>
    </html>
  );
}
