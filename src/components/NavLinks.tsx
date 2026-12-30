"use client";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/catalog";

type Item = { href: string; label: string; short?: string };
const SHORT: Record<string, string> = { "bead-bracelets": "חרוזים", "leather-rope": "עור וחבל" };
const CATS: Item[] = CATEGORIES.map((c) => ({ href: `/shop?c=${c.slug}`, label: c.name, short: SHORT[c.slug] }));
const menu = (gift?: string): Item[] => [{ href: "/shop", label: "חנות" }, ...CATS, ...(gift ? [{ href: `/collections/${gift}`, label: "מתנות" }] : []), { href: "/about", label: "אודות" }];

function Links({ current, strip, gift }: { current: string; strip: boolean; gift?: string }) {
  return (
    <nav className={strip ? "cat-strip" : "main-nav"} aria-label={strip ? "קטגוריות" : "ראשי"}
      // בפס הנגלל: קישור שמקבל פוקוס נגלל כולו אל התצוגה
      onFocus={strip ? (e) => (e.target as HTMLElement).scrollIntoView({ block: "nearest", inline: "center" }) : undefined}>
      {(strip ? CATS : menu(gift)).map((l) => (<Link key={l.href} href={l.href} aria-current={l.href === current ? "page" : undefined}>{(strip && l.short) || l.label}</Link>))}
    </nav>
  );
}
function Current({ strip, gift }: { strip: boolean; gift?: string }) {
  const path = usePathname();
  const c = useSearchParams().get("c");
  return <Links strip={strip} gift={gift} current={path === "/shop" && c ? `/shop?c=${c}` : path} />;
}
/** התפריט במחשב, עם סימון העמוד הנוכחי */
export default function NavLinks({ strip = false, gift }: { strip?: boolean; gift?: string }) {
  return <Suspense fallback={<Links current="" strip={strip} gift={gift} />}><Current strip={strip} gift={gift} /></Suspense>;
}
