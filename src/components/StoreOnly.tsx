"use client";
import { usePathname } from "next/navigation";

/** כותרת ותחתית של החנות לא מוצגות בניהול. */
export default function StoreOnly({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith("/admin") ? null : <>{children}</>;
}
