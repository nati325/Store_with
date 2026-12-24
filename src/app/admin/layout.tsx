import Link from "next/link";
export const metadata = { title: "ניהול", robots: { index: false } };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap admin" style={{ paddingBottom: 64 }}>
      <nav className="admin-nav no-print" aria-label="ניהול">
        <Link href="/admin">סקירה</Link>
        <Link href="/admin/orders">הזמנות</Link>
        <Link href="/admin/products">מוצרים</Link>
        <Link href="/admin/collections">קולקציות</Link>
        <Link href="/admin/messages">פניות</Link>
        <Link href="/admin/social">המלצות</Link>
      </nav>
      {children}
    </div>
  );
}
