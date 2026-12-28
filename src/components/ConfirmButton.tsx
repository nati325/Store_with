"use client";
/** כפתור מחיקה ששואל לפני שהטופס נשלח. */
export default function ConfirmButton({ message, children }: { message: string; children: React.ReactNode }) {
  return <button className="btn secondary small" onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>;
}
