"use client";
import { useEffect, useRef, useState } from "react";
import type { BeadKind } from "@/lib/bead3d";

type Handle = { rotate(dx: number, dy: number): void; dispose(): void };

export default function Bracelet3D({ kind }: { kind: BeadKind }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<Handle>();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    // הספרייה נטענת רק אחרי הלחיצה
    import("@/lib/beadScene")
      .then(({ mountBracelet }) => {
        if (cancelled || !host.current) return;
        handle.current = mountBracelet(host.current, kind);
      })
      .catch(() => setFailed(true));
    return () => { cancelled = true; handle.current?.dispose(); handle.current = undefined; };
  }, [open, kind]);

  function onKey(e: React.KeyboardEvent) {
    const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (d) { e.preventDefault(); handle.current?.rotate(d[0], d[1]); }
  }

  return (
    <div className={open ? "viewer open" : "viewer"}>
      {open && (failed
        ? <p className="viewer-stage hint" role="alert">התצוגה לא נטענה בדפדפן הזה.</p>
        : <>
            <div ref={host} className="viewer-stage" tabIndex={0} role="group" aria-label="הדמיה של הצמיד. מסובבים בגרירה או במקשי החצים" onKeyDown={onKey} />
            <p className="hint">גוררים כדי לסובב. זו הדמיה, והחרוזים האמיתיים משתנים מעט.</p>
          </>)}
      <button type="button" className="viewer-btn" aria-expanded={open} aria-label={open ? "סגירת תצוגת הסיבוב" : undefined} onClick={() => { setOpen(!open); setFailed(false); }}>
        {open ? "✕" : <>סיבוב <bdi dir="ltr">360°</bdi></>}
      </button>
    </div>
  );
}
