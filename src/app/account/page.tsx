import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import { db } from "@/lib/db";
import { currentCustomer, googleConfig } from "@/lib/account";
import { consentText } from "@/lib/promoText";
import { getPromo } from "@/lib/promo";
import { site } from "@/lib/site";
import { formatILS } from "@/lib/pricing";
import { CUSTOMER_STATUS } from "@/lib/statuses";

export const dynamic = "force-dynamic";
export const metadata = { title: "החשבון שלי", robots: { index: false } };

export default async function Account({ searchParams }: { searchParams: { error?: string } }) {
  const [c, promo] = await Promise.all([currentCustomer(), getPromo()]);
  if (!c) {
    return (
      <div className="wrap account">
        <h1>התחברות והרשמה</h1>
        {promo.enabled && <p>נרשמים ומקבלים {promo.percent}% הנחה על ההזמנה הראשונה.</p>}
        {searchParams.error === "google" && <p className="error" role="alert">ההתחברות עם Google לא הצליחה. נסו שוב.</p>}
        <AuthForm google={!!googleConfig()} consent={consentText(site.name)} />
        <p className="muted small">שכחתם סיסמה? <Link href="/contact" className="ul">כתבו לנו</Link>. <Link href="/privacy" className="ul">פרטיות</Link></p>
      </div>
    );
  }
  // רק הזמנות שנעשו כשהלקוח היה מחובר. אימייל שלא אומת לא פותח הזמנות אחרות
  const orders = await db.order.findMany({ where: { customerId: c.id }, orderBy: { id: "desc" }, take: 20 });
  return (
    <div className="wrap account">
      <h1>החשבון שלי</h1>
      <p dir="ltr">{c.email}</p>
      <h2>ההזמנות שלי</h2>
      {orders.length === 0 ? <p className="muted">עוד אין הזמנות. <Link href="/shop" className="ul">לחנות</Link></p> : (
        <ul>{orders.map((o) => (<li key={o.id}><Link href={`/order/${o.number}?t=${o.token}`} className="ul"><bdi dir="ltr">{o.number}</bdi></Link> · {o.createdAt.toLocaleDateString("he-IL")} · {formatILS(o.total)} · {CUSTOMER_STATUS[o.status] ?? o.status}</li>))}</ul>
      )}
      <form action="/api/auth/logout" method="post"><button className="btn secondary">התנתקות</button></form>
    </div>
  );
}
