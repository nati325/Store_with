"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  home: <path d="M4 11l8-7 8 7v9H4z" />,
  shop: <><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8" r="1.3" /></>,
  about: <><path d="M3 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3z" /><path d="M21 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14" /><circle cx="12" cy="17" r=".6" fill="currentColor" /></>,
};
const ITEMS = [
  { href: "/", label: "בית", icon: I.home, match: (p: string) => p === "/" },
  { href: "/shop", label: "חנות", icon: I.shop, match: (p: string) => p.startsWith("/shop") || p.startsWith("/products") || p.startsWith("/collections") },
  { href: "/about", label: "אודות", icon: I.about, match: (p: string) => p.startsWith("/about") },
  { href: "/contact", label: "עזרה", icon: I.help, match: (p: string) => p.startsWith("/contact") || p.startsWith("/size-guide") },
];

/** סרגל ניווט תחתון במובייל. */
export default function BottomNav() {
  const p = usePathname();
  if (p.startsWith("/admin")) return null;
  return (
    <nav className="bottom-nav no-print" aria-label="ניווט מהיר">
      {ITEMS.map((it) => (
        <Link key={it.href} href={it.href} aria-current={it.match(p) ? "page" : undefined}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">{it.icon}</svg>
          <span>{it.label}</span>
        </Link>
      ))}
    </nav>
  );
}
