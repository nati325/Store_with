import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import { Frank_Ruhl_Libre } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import CartLink from "@/components/CartLink";
import { site, whatsappLink } from "@/lib/site";
import Logo from "@/components/Logo";
import MobileMenu from "@/components/MobileMenu";
import BottomNav from "@/components/BottomNav";
import { CATEGORIES } from "@/lib/catalog";
import { shippingPolicy, formatILS } from "@/lib/pricing";
import { db } from "@/lib/db";

const serif = Frank_Ruhl_Libre({ subsets: ["hebrew", "latin"], variable: "--font-serif", weight: ["300", "400", "500", "700"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: `${site.name} | תכשיטי גברים מחומרים טבעיים`, template: `%s | ${site.name}` },
  description: "שרשראות חרוזים, צמידים מאבן, עץ, עור וחבל, תליונים וטבעות. תכשיטים פשוטים לגבר, מחומרים טבעיים.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1f2e24" };
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const wa = whatsappLink("שלום, יש לי שאלה על תכשיט");
  const ship = shippingPolicy();
  const collections = await db.collection.findMany({ where: { active: true }, select: { slug: true, title: true }, orderBy: { id: "asc" } }).catch(() => []);
  return (
    <html lang="he" dir="rtl" className={serif.variable}>
      <body>
        <CartProvider>
          <a href="#main" className="skip">דילוג לתוכן</a>
          <div className="announce" role="note">{ship.freeOver > 0 ? `משלוח חינם בהזמנה מעל ${formatILS(ship.freeOver)}` : "משלוח עד הבית לכל הארץ"}</div>
          <header className="top">
            <div className="wrap bar">
              <div className="bar-start">
                <MobileMenu collections={collections} />
                <Link href="/" className="logo" aria-label={`${site.name}, דף הבית`}><Logo /></Link>
              </div>
              <nav className="main-nav" aria-label="ראשי">
                {CATEGORIES.map((c) => (<Link key={c.slug} href={`/shop?c=${c.slug}`}>{c.name}</Link>))}
                <Link href="/about">אודות</Link>
              </nav>
              <div className="bar-tools">
                <Link href="/shop?focus=search" className="icon-btn" aria-label="חיפוש">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M20 20l-4.6-4.6" strokeLinecap="round" /></svg>
                </Link>
                <CartLink />
              </div>
            </div>
          </header>
          <main id="main">{children}</main>
          <footer className="foot">
            <div className="wrap foot-grid">
              <div>
                <div className="logo"><Logo /></div>
                <p className="foot-about">תכשיטים פשוטים לגבר, מאבן, עץ, עור וחבל. בלי נצנצים, בלי גורמטים. משהו שעונדים כל יום.</p>
              </div>
              <div>
                <h2 className="foot-h">חנות</h2>
                <nav aria-label="קטגוריות בתחתית">
                  {CATEGORIES.map((c) => (<Link key={c.slug} href={`/shop?c=${c.slug}`}>{c.name}</Link>))}
                  <Link href="/size-guide">מדריך מידות</Link>
                </nav>
              </div>
              <div>
                <h2 className="foot-h">שירות</h2>
                <div className="foot-contact">
                  <Link href="/about">אודות</Link>
                  <Link href="/contact">צור קשר</Link>
                  {site.phone && <a href={`tel:${site.phone}`}>טלפון: <span dir="ltr">{site.phone}</span></a>}
                  {site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}
                  {wa && <a href={wa} rel="noopener noreferrer" target="_blank">וואטסאפ</a>}
                  <Link href="/#faq">שאלות נפוצות</Link>
                </div>
              </div>
            </div>
            <div className="foot-bottom">
              <div className="wrap">
                <span>© {new Date().getFullYear()} {site.name}</span>
                <nav aria-label="משפטי"><Link href="/terms">תקנון ומדיניות החזרות</Link><Link href="/privacy">פרטיות</Link><Link href="/accessibility">הצהרת נגישות</Link></nav>
              </div>
            </div>
          </footer>
          <BottomNav />
          {wa && (
            <aside aria-label="שיחה בוואטסאפ">
              <a className="wa-fab no-print" href={wa} target="_blank" rel="noopener noreferrer" aria-label="שיחה בוואטסאפ">
                <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3z" /></svg>
              </a>
            </aside>
          )}
          {site.plausibleDomain && <Script defer data-domain={site.plausibleDomain} src="https://plausible.io/js/script.js" strategy="afterInteractive" />}
        </CartProvider>
      </body>
    </html>
  );
}
