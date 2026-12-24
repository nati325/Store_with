"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/shop", label: "כל התכשיטים" },
  { href: "/shop?c=necklaces", label: "שרשראות" },
  { href: "/shop?c=bead-bracelets", label: "צמידי חרוזים" },
  { href: "/shop?c=leather-rope", label: "צמידי עור וחבל" },
  { href: "/shop?c=pendants-rings", label: "תליונים וטבעות" },
  { href: "/size-guide", label: "מדריך מידות" },
  { href: "/contact", label: "צור קשר" },
];

/** תפריט למסכים צרים. בדסקטופ מוסתר, והקישורים מוצגים בשורה. */
export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button type="button" className="menu-btn" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "סגירת התפריט" : "פתיחת התפריט"} onClick={() => setOpen(!open)}>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <div id="mobile-menu" className="mobile-menu">
          {LINKS.map((l) => (<Link key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</Link>))}
        </div>
      )}
    </>
  );
}
