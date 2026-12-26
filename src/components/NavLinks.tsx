"use client";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/catalog";

const LINKS = [...CATEGORIES.map((c) => ({ href: `/shop?c=${c.slug}`, label: c.name })), { href: "/about", label: "אודות" }];

function Links({ current }: { current: string }) {
  return (
    <nav className="main-nav" aria-label="ראשי">
      {LINKS.map((l) => (<Link key={l.href} href={l.href} aria-current={l.href === current ? "page" : undefined}>{l.label}</Link>))}
    </nav>
  );
}
function Current() {
  const path = usePathname();
  const c = useSearchParams().get("c");
  return <Links current={path === "/shop" && c ? `/shop?c=${c}` : path} />;
}
/** התפריט במחשב, עם סימון העמוד הנוכחי */
export default function NavLinks() {
  return <Suspense fallback={<Links current="" />}><Current /></Suspense>;
}
