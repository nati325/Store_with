import StoreOnly from "@/components/StoreOnly";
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
import NavLinks from "@/components/NavLinks";
import AnnounceBar, { type Note } from "@/components/AnnounceBar";
import { BUNDLE_NAME } from "@/lib/bundle";
import { estimateArrival, fmtDate } from "@/lib/delivery";
import { currentCustomer, googleConfig } from "@/lib/account";
import PromoPopup from "@/components/PromoPopup";
import PromoLink from "@/components/PromoLink";
import { consentText } from "@/lib/promoText";
import { CATEGORIES } from "@/lib/catalog";
import { shippingPolicy, formatILS } from "@/lib/pricing";
import { db } from "@/lib/db";
import { cardcomConfig } from "@/lib/cardcom";

const sans = Heebo({ subsets: ["hebrew", "latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: `${site.name} | תכשיטי גברים מחומרים טבעיים`, template: `%s | ${site.name}` },
  description: "שרשראות חרוזים, צמידים מאבן, עץ, עור וחבל, תליונים וטבעות. תכשיטים פשוטים לגבר, מחומרים טבעיים.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f6f4ef" };
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const wa = whatsappLink("שלום, יש לי שאלה על תכשיט");
  const ship = shippingPolicy();
  const collections = await db.collection.findMany({ where: { active: true }, select: { slug: true, title: true }, orderBy: { id: "asc" } }).catch(() => []);
  const promo = await db.promoConfig.findUnique({ where: { id: 1 } }).catch(() => null);
  const customer = await currentCustomer().catch(() => null);
  // רק הטבות שבאמת מופעלות ומחושבות בקופה
  const arrival = estimateArrival();
  const notes: Note[] = [
    ...(promo?.bundle ? [{ text: BUNDLE_NAME, href: "/shop?c=bead-bracelets" }] : []),
    ...(promo?.enabled && !customer ? [{ text: `${promo.percent}% הנחה להזמנה ראשונה בהרשמה`, promo: true }] : []),
    { text: ship.freeOver > 0 ? `משלוח חינם בהזמנה מעל ${formatILS(ship.freeOver)}` : "משלוח עד הבית לכל הארץ", href: "/shipping" },
    ...(arrival ? [{ text: `הזמנה היום: צפוי להגיע עד ${fmtDate(arrival)}` }] : []),
    ...(promo?.giftWrap ? [{ text: "קונים במתנה? אריזה ללא תוספת" }] : []),
    { text: "המידה לא התאימה? כתבו לנו ונחליף", href: "/contact" },
  ].slice(0, 5);
  return (
    <html lang="he" dir="rtl" className={`${sans.variable}`}>
      <body>
        <CartProvider>
          <a href="#main" className="skip">דילוג לתוכן</a>
          <StoreOnly>
          <AnnounceBar notes={notes} />
          <header className="top">
            <div className="wrap bar">
              <div className="bar-start">
                <MobileMenu collections={collections} signedIn={!!customer} />
              </div>
              <Link href="/" className="logo"><Logo /><span className="sr-only">, דף הבית</span></Link>
              <NavLinks gift={collections.find((c) => c.slug === "gift-for-dad")?.slug} />
              <div className="bar-tools">
                <Link href="/shop?focus=search" className="tool-link hide-sm">חיפוש</Link>
                <Link href="/account" className="tool-link hide-sm">{customer ? "החשבון שלי" : "התחברות"}</Link>
                <CartLink />
              </div>
            </div>
            <NavLinks strip />
          </header>
          </StoreOnly>
          <main id="main">{children}</main>
          <StoreOnly>
          <footer className="foot">
            <div className="wrap foot-grid">
              <div>
                <div className="logo"><Logo /></div>
                <p className="foot-about">תכשיטים פשוטים לגבר, מאבן, עץ, עור וחבל. בלי נצנצים, בלי גורמטים. משהו שעונדים כל יום.</p>
              </div>
              <div>
                <h2 className="foot-h">חנות</h2>
                <nav aria-label="קטגוריות בתחתית">
                  <Link href="/shop">כל התכשיטים</Link>
                  {CATEGORIES.map((c) => (<Link key={c.slug} href={`/shop?c=${c.slug}`}>{c.name}</Link>))}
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
                  <Link href="/size-guide">מדריך מידות</Link>
                  <Link href="/shipping">משלוחים והחלפות</Link>
                  <Link href="/account">{customer ? "החשבון שלי" : "התחברות והרשמה"}</Link>
                  {promo?.enabled && !customer && <PromoLink percent={promo.percent} />}
                </div>
              </div>
            </div>
            {(site.businessName || site.businessId) && (
              <p className="wrap foot-biz">{[site.businessName, site.businessId && `עוסק ${site.businessId}`, site.businessAddress].filter(Boolean).join(" · ")}</p>
            )}
            <div className="foot-bottom">
              <div className="wrap">
                <span>© {new Date().getFullYear()} {site.name}</span>
                {cardcomConfig() && <span>תשלום בכרטיס אשראי בדף מאובטח</span>}
                <nav aria-label="משפטי"><Link href="/terms">תקנון ומדיניות החזרות</Link><Link href="/privacy">פרטיות</Link><Link href="/accessibility">הצהרת נגישות</Link></nav>
              </div>
            </div>
          </footer>
          {promo?.enabled && <PromoPopup percent={promo.percent} bundle={promo.bundle} signedIn={!!customer} google={!!googleConfig()} consent={consentText(site.name)} />}
          </StoreOnly>
          {site.plausibleDomain && <Script defer data-domain={site.plausibleDomain} src="https://plausible.io/js/script.js" strategy="afterInteractive" />}
        </CartProvider>
      </body>
    </html>
  );
}
