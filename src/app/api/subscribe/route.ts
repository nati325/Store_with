import { NextResponse } from "next/server";
import { hasNul } from "@/lib/input";
import { allow, clientIp } from "@/lib/ratelimit";
import { getPromo, subscribe } from "@/lib/promo";
import { sendMail, siteUrl } from "@/lib/mail";
import { mailFooter } from "@/lib/orderMail";

export async function POST(req: Request) {
  if (!allow("subscribe:" + clientIp(req), 5, 60 * 60 * 1000)) return NextResponse.json({ error: "יותר מדי ניסיונות. נסו שוב מאוחר יותר" }, { status: 429 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object" || hasNul(b)) return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });
  if (typeof b.website === "string" && b.website) return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 }); // שדה פיתיון
  if (typeof b.email !== "string" || b.email.length > 160 || !/^\S+@\S+\.\S+$/.test(b.email.trim())) return NextResponse.json({ error: "כתובת אימייל לא תקינה", field: "email" }, { status: 400 });
  if (b.consent !== true) return NextResponse.json({ error: "כדי להירשם צריך לסמן את ההסכמה לדיוור", field: "consent" }, { status: 400 });
  if (!(await getPromo()).enabled) return NextResponse.json({ error: "ההרשמה סגורה כרגע" }, { status: 409 });
  const s = await subscribe(b.email);
  const until = s.expiresAt.toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" });
  await sendMail({ to: s.email, subject: `קוד ההנחה שלכם: ${s.code}`, text: `קוד אישי ל-${s.percent}% הנחה על ההזמנה הראשונה: ${s.code}\nבתוקף עד ${until}.\n\nלהסרה מהדיוור: ${siteUrl()}/unsubscribe?t=${s.token}${mailFooter()}` });
  return NextResponse.json({ code: s.code, percent: s.percent, until });
}
