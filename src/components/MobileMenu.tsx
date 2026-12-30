"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { trapTab } from "@/lib/focusTrap";
import { CATEGORIES } from "@/lib/catalog";

type Col = { slug: string; title: string };

/** תפריט צד (מגירה), בכל גדלי המסך. */
export default function MobileMenu({ collections = [], signedIn = false }: { collections?: Col[]; signedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(true);
  const path = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus({ preventScroll: true }); // המגירה עוד מחליקה פנימה
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btnRef.current?.focus(); } trapTab(e, drawerRef.current); };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <>
      <button ref={btnRef} type="button" className="menu-btn" aria-expanded={open} aria-controls="drawer" aria-label="פתיחת התפריט" onClick={() => setOpen(true)}>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 6.5h18M3 12h18M3 17.5h18" /></svg>
      </button>
      {open && <div className="drawer-backdrop" onClick={close} aria-hidden="true" />}
      <div id="drawer" ref={drawerRef} className={`drawer${open ? " open" : ""}`} role="dialog" aria-modal="true" aria-label="תפריט" hidden={!open}>
        <div className="drawer-top">
          <Link href="/account" onClick={close} className="drawer-account">{signedIn ? "החשבון שלי" : "התחברות והרשמה"}</Link>
          <button ref={closeRef} type="button" className="icon-btn" aria-label="סגירת התפריט" onClick={close}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <nav aria-label="תפריט ראשי" className="drawer-nav">
          <Link href="/" onClick={close}>דף הבית</Link>
          <button type="button" className="drawer-group" aria-expanded={shopOpen} onClick={() => setShopOpen(!shopOpen)}>
            <span>תכשיטים לגבר</span>
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={shopOpen ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} /></svg>
          </button>
          {shopOpen && (
            <div className="drawer-sub">
              <Link href="/shop" onClick={close}>כל התכשיטים</Link>
              <span className="drawer-label">לפי סוג</span>
              {CATEGORIES.map((c) => (<Link key={c.slug} href={`/shop?c=${c.slug}`} onClick={close}>{c.name}</Link>))}
              {collections.length > 0 && <span className="drawer-label">לפי סגנון</span>}
              {collections.map((c) => (<Link key={c.slug} href={`/collections/${c.slug}`} onClick={close}>{c.title}</Link>))}
            </div>
          )}
          <Link href="/shop?sort=new" onClick={close}>חדש באתר</Link>
          <Link href="/shipping" onClick={close}>משלוחים והחלפות</Link>
          <Link href="/size-guide" onClick={close}>מדריך מידות</Link>
          <Link href="/about" onClick={close}>אודות</Link>
          <Link href="/contact" onClick={close}>צור קשר</Link>
        </nav>
      </div>
    </>
  );
}
