"use client";
import { useRouter, useSearchParams } from "next/navigation";

export const SORTS = [["", "מומלצים"], ["best", "הנמכרים ביותר"], ["new", "חדש באתר"], ["price-asc", "מחיר: מהנמוך לגבוה"], ["price-desc", "מחיר: מהגבוה לנמוך"]] as const;

export default function SortSelect({ hasSales }: { hasSales: boolean }) {
  const router = useRouter(); const sp = useSearchParams();
  return (
    <label className="sort">
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M8 4v16M4 16l4 4 4-4M16 20V4M12 8l4-4 4 4" /></svg>
      <span className="sr-only">מיון</span>
      <select value={sp.get("sort") ?? ""} onChange={(e) => { const q = new URLSearchParams(sp.toString()); if (e.target.value) q.set("sort", e.target.value); else q.delete("sort"); router.push("/shop?" + q.toString()); }}>
        {SORTS.filter(([v]) => v !== "best" || hasSales).map(([v, l]) => (<option key={v} value={v}>{l}</option>))}
      </select>
    </label>
  );
}
