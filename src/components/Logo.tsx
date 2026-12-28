import { site } from "@/lib/site";

/** סימן זמני (לאייקון בלבד): שלושה חרוזים על חוט. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo-icon" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M3 13c8 16 26 16 34 0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity=".7" />
      <circle cx="12" cy="22.4" r="4.6" fill="#6f6a62" /><circle cx="20" cy="25" r="5.2" fill="#8a6a4a" /><circle cx="28" cy="22.4" r="4.6" fill="#6b7556" />
    </svg>
  );
}

/** לוגו טקסט: שם בסריף ושורת משנה לטינית קטנה. זמני, עד שייבחר שם ולוגו. */
export default function Logo() {
  return (
    <span className="wordmark">
      <span className="wm-name">{site.name}</span>
      <span className="wm-sub" aria-hidden="true" translate="no">{process.env.SITE_NAME_LATIN || "SHORESH"}</span>
    </span>
  );
}
