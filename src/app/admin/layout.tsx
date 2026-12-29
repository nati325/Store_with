import { cookies } from "next/headers";
import Flash from "@/components/Flash";
import { FLASH } from "@/lib/flash";
import Link from "next/link";
import { isAdmin } from "@/lib/admin";
import { logout } from "./logout";
export const metadata = { title: "ניהול", robots: { index: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap admin" style={{ paddingBottom: 64 }}>
      <nav className="admin-nav no-print" aria-label="ניהול">
        {(await isAdmin()) && (
          <>
            <Link href="/admin">סקירה</Link>
            <Link href="/admin/orders">הזמנות</Link>
            <Link href="/admin/products">מוצרים</Link>
            <Link href="/admin/collections">קולקציות</Link>
            <Link href="/admin/messages">פניות</Link>
            <Link href="/admin/social">המלצות</Link>
            <Link href="/admin/home">דף הבית</Link>
            <Link href="/admin/promo">מבצעים ונרשמים</Link>
          </>
        )}
        <Link href="/">לחנות</Link>
        {(await isAdmin()) && <form action={logout}><button className="btn secondary small">יציאה</button></form>}
      </nav>
      <Flash value={cookies().get(FLASH)?.value} />
      {children}
    </div>
  );
}
