"use client";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/catalog";

const LINKS = [{ href: "/shop", label: "חנות" }, ...CATEGORIES.map((c) => ({ href: `/shop?c=${c.slug}`, label: c.name })), { href: "/size-guide", label: "מדריך מידות" }];

function Links({ current, strip }: { current: string; strip: boolean }) {
  return (
    <nav className={strip ? "cat-strip" : "main-nav"} aria-label={strip ? "קטגוריות" : "ראשי"}
      // בפס הנגלל: קישור שמקבל פוקוס נגלל כולו אל התצוגה
      onFocus={strip ? (e) => (e.target as HTMLElement).scrollIntoView({ block: "nearest", inline: "center" }) : undefined}>
      {(strip ? LINKS.slice(0, -1) : LINKS).map((l) => (<Link key={l.href} href={l.href} aria-current={l.href === current ? "page" : undefined}>{l.label}</Link>))}
    </nav>
  );
}
function Current({ strip }: { strip: boolean }) {
  const path = usePathname();
  const c = useSearchParams().get("c");
  return <Links strip={strip} current={path === "/shop" && c ? `/shop?c=${c}` : path} />;
}
/** התפריט במחשב, עם סימון העמוד הנוכחי */
export default function NavLinks({ strip = false }: { strip?: boolean }) {
  return <Suspense fallback={<Links current="" strip={strip} />}><Current strip={strip} /></Suspense>;
}
