import Link from "next/link";
import { formatILS, shippingPolicy } from "@/lib/pricing";
import { shippingDays } from "@/lib/delivery";

export const dynamic = "force-dynamic";
export const metadata = { title: "משלוחים והחלפות", description: "עלות וזמן משלוח, החלפת מידה וביטול עסקה." };

export default function Shipping() {
  const ship = shippingPolicy();
  return (
    <div className="wrap narrow page">
      <h1>משלוחים והחלפות</h1>
      <h2>משלוח</h2>
      <p>משלוח עולה {formatILS(ship.fee)}{ship.freeOver > 0 ? `, ובהזמנה מעל ${formatILS(ship.freeOver)} הוא חינם` : ""}. זמן ההגעה המשוער הוא {shippingDays()} ימי עסקים (ראשון עד חמישי, בלי חגים וערבי חג). התאריך המשוער מופיע בעמוד המוצר ובסל.</p>
      <h2>החלפת מידה</h2>
      <p>המידה לא התאימה? <Link href="/contact" className="ul">כתבו לנו</Link> עם מספר ההזמנה ונעזור בהחלפה.</p>
      <h2>ביטול והחזרה</h2>
      <p>אפשר לבטל עסקה עד 14 יום מקבלת המוצר, לפי חוק הגנת הצרכן ובתנאים שב<Link href="/terms" className="ul">תקנון</Link>.</p>
    </div>
  );
}
