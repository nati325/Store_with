import Link from "next/link";
import { formatILS, shippingPolicy } from "@/lib/pricing";
import { cardcomConfig } from "@/lib/cardcom";
import { shippingDays } from "@/lib/delivery";

const ICON = {
  truck: <><path d="M2.5 6.5h11v10h-11z" /><path d="M13.5 10h4l3 3.2v3.3h-7" /><circle cx="6.5" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></>,
  back: <><path d="M4 9h11a5 5 0 0 1 0 10H9" /><path d="M8 5L4 9l4 4" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="1" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
  size: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /></>,
};

/** שורת אמון: רק הבטחות שמופיעות בתקנון ובהגדרות המשלוח. */
export default function Trust({ compact = false, line = false }: { compact?: boolean; line?: boolean }) {
  const ship = shippingPolicy();
  const card = !!cardcomConfig();
  const items = [
    { icon: ICON.truck, title: ship.freeOver > 0 ? `משלוח חינם מעל ${formatILS(ship.freeOver)}` : "משלוח עד הבית", text: `${shippingDays()} ימי עסקים` },
    { icon: ICON.back, title: "ביטול עד 14 יום", text: "לפי חוק הגנת הצרכן", href: "/terms" },
    { icon: ICON.size, title: "המידה לא התאימה?", text: "כתבו לנו ונחליף", href: "/size-guide" },
    card ? { icon: ICON.lock, title: "תשלום מאובטח", text: "בדף של חברת הסליקה" } : { icon: ICON.lock, title: "תשלום בתיאום", text: "נחזור אליכם אחרי ההזמנה" },
  ];
  if (line) return (
    <p className="trust-line">{items[0].title} · {items[0].text} · <Link href="/terms" className="ul">{items[1].title}</Link></p>
  );
  if (compact) return (
    <ul className="trust-lines">
      <li>{ship.fee > 0 ? `משלוח ${formatILS(ship.fee)}` : "משלוח חינם"}{ship.fee > 0 && ship.freeOver > 0 ? `, חינם מעל ${formatILS(ship.freeOver)}` : ""} · {shippingDays()} ימי עסקים</li>
      <li><Link href="/terms">ביטול עד 14 יום</Link> · <Link href="/shipping">החלפת מידה</Link> · {card ? "תשלום מאובטח" : "תשלום בתיאום"}</li>
    </ul>
  );
  return (
    <ul className="trust">
      {items.map((i) => (
        <li key={i.title}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{i.icon}</svg>
          <span><b>{i.title}</b>{i.href ? <Link href={i.href}>{i.text}</Link> : <span>{i.text}</span>}</span>
        </li>
      ))}
    </ul>
  );
}
