type Kind = "mug" | "tote" | "gift" | "lanyard";


export function kindFor(slug: string, category = ""): Kind {
  const s = slug.toLowerCase();
  if (s.includes("mug") || category.includes("לעובדים")) return "mug";
  if (s.includes("tote") || s.includes("bag") || category.includes("מותג")) return "tote";
  if (s.includes("lanyard") || category.includes("אירועים")) return "lanyard";
  return "gift";
}

function Icon({ kind }: { kind: Kind }) {
  const stroke = { stroke: "#b9b9b9", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const fill = "#ffffff";
  switch (kind) {
    case "mug":
      return (<g {...stroke} fill="none">
        <rect x="140" y="115" width="104" height="112" rx="16" fill={fill} />
        <path d="M244 135h20a26 26 0 0 1 0 52h-20" />
        <circle cx="192" cy="171" r="20" />
        <path d="M170 92c-6-10 6-16 0-26M196 92c-6-10 6-16 0-26M222 92c-6-10 6-16 0-26" opacity=".6" />
      </g>);
    case "tote":
      return (<g {...stroke} fill="none">
        <path d="M128 130h144l14 124H114z" fill={fill} />
        <path d="M166 130c0-52 68-52 68 0" />
        <path d="M172 190h56M180 212h40" opacity=".7" />
      </g>);
    case "lanyard":
      return (<g {...stroke} fill="none">
        <path d="M146 52l50 120M254 52l-50 120" />
        <rect x="158" y="172" width="84" height="104" rx="12" fill={fill} />
        <path d="M188 172v-12h24v12" />
        <circle cx="200" cy="210" r="16" />
        <path d="M176 248h48M184 262h32" opacity=".7" />
      </g>);
    default:
      return (<g {...stroke} fill="none">
        <rect x="128" y="150" width="144" height="100" rx="6" fill={fill} />
        <rect x="118" y="124" width="164" height="30" rx="6" fill={fill} />
        <path d="M200 124v126" />
        <path d="M200 124c-10-34-52-34-42-8 6 14 30 8 42 8zM200 124c10-34 52-34 42-8-6 14-30 8-42 8z" />
      </g>);
  }
}

const LOGO_BOX: Record<Kind, [number, number, number, number]> = { mug: [164, 145, 56, 56], tote: [165, 168, 70, 52], lanyard: [176, 188, 48, 44], gift: [144, 166, 46, 46] };

export default function ProductArt({ slug, category, compact = false, imageUrl, logoSrc, alt = "" }: { slug: string; category?: string; compact?: boolean; imageUrl?: string; logoSrc?: string; alt?: string }) {
  if (imageUrl) {
    return (
      <div className="art-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={compact ? "art art-sm" : "art"} src={imageUrl} alt={alt} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logoSrc && <img className="art-logo" src={logoSrc} alt="הלוגו שלכם, מונח על המוצר להמחשה" />}
      </div>
    );
  }
  const kind = kindFor(slug, category);
  return (
    <svg className={compact ? "art art-sm" : "art"} viewBox="0 0 400 300" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="300" fill="#f4f4f4" />
      <Icon kind={kind} />
      {logoSrc && (() => { const [x, y, w, h] = LOGO_BOX[kind]; return <image href={logoSrc} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid meet" />; })()}
    </svg>
  );
}
