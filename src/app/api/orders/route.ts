import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { priceLines } from "@/lib/orders";
import { BUNDLE_NAME } from "@/lib/bundle";
import { findCoupon, hasEarlierOrder, normalizeCode, releaseCoupon } from "@/lib/promo";
import { hasNul, parseLines, validPhone } from "@/lib/input";
import { allow, clientIp } from "@/lib/ratelimit";
import { sendMail, siteUrl } from "@/lib/mail";
import { formatILS } from "@/lib/pricing";
import { newToken, orderLink, mailFooter } from "@/lib/orderMail";
import { addPaymentPage, cardcomConfig, createPayment } from "@/lib/cardcom";

const REQUIRED = ["customerName", "email", "phone", "address", "city"] as const;

/** יצירת הזמנה ומעבר לתשלום. עם Cardcom מוגדר מחזירים כתובת לדף התשלום המאובטח. */
export async function POST(req: Request) {
  if (!allow("order:" + clientIp(req), 10, 60 * 60 * 1000)) return NextResponse.json({ error: "יותר מדי ניסיונות. נסו שוב מאוחר יותר" }, { status: 429 });
  const body = await req.json().catch(() => null);
  if (body && typeof body.website === "string" && body.website) return NextResponse.json({ redirect: "/" }); // שדה פיתיון
  const input = parseLines(body?.lines);
  if (!input || hasNul(body)) return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });
  for (const f of REQUIRED) if (typeof body[f] !== "string" || !body[f].trim()) return NextResponse.json({ error: "נא למלא את כל שדות החובה", field: f }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(body.email)) return NextResponse.json({ error: "כתובת אימייל לא תקינה", field: "email" }, { status: 400 });
  if (!validPhone(body.phone)) return NextResponse.json({ error: "מספר טלפון לא תקין", field: "phone" }, { status: 400 });

  // שליחה חוזרת של אותה בקשה (התשובה אבדה ברשת) מחזירה את ההזמנה שכבר נוצרה
  const requestId = typeof body.requestId === "string" && /^[a-z0-9-]{16,64}$/.test(body.requestId) ? body.requestId : null;
  const existing = async () => {
    const o = requestId ? (await db.orderRequest.findUnique({ where: { id: requestId }, include: { order: true } }))?.order : null;
    return o && o.email === body.email.trim().slice(0, 160) ? NextResponse.json({ redirect: `/order/${o.number}?t=${o.token}`, number: o.number, token: o.token }) : null;
  };
  const before = await existing();
  if (before) return before;

  const code = normalizeCode(body.coupon);
  const badCoupon = (error: string) => NextResponse.json({ error, field: "coupon" }, { status: 400 });
  const c = code ? await findCoupon(code) : null;
  const priced = await priceLines(input, c && !("error" in c) ? c.percent : 0);
  if (!priced.ok) return NextResponse.json({ error: "יש בסל פריטים שצריך לתקן (מידה, מלאי או כמות)" }, { status: 400 });
  // כשהמבצע גדול מהקוד, הקוד לא משתתף בהזמנה ולכן גם לא חוסם אותה
  if (c && priced.applied !== "bundle") {
    if ("error" in c) return badCoupon(c.error!);
    if (c.email !== body.email.trim().toLowerCase()) return badCoupon("הקוד אישי: צריך להזמין עם כתובת האימייל שאיתה נרשמתם");
    if (await hasEarlierOrder(body.email, body.phone)) return badCoupon("ההנחה היא להזמנה הראשונה בלבד");
    await releaseCoupon(code);
  }

  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const gift = body.gift === "on" && !!(await db.promoConfig.findUnique({ where: { id: 1 }, select: { giftWrap: true } }))?.giftWrap;
  const number = "SH-" + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, "0");
  const create = () => db.order.create({
    data: {
      ...(requestId ? { request: { create: { id: requestId } } } : {}),
      number, token: newToken(), status: "PENDING_PAYMENT",
      customerName: str(body.customerName, 120), email: str(body.email, 160), phone: str(body.phone, 30),
      address: str(body.address, 200), city: str(body.city, 80), notes: str(body.notes, 500),
      subtotal: priced.subtotal, shipping: priced.shipping, total: priced.total,
      discount: priced.discount,
      gift, giftNote: gift ? str(body.giftNote, 200) : "",
      discountLabel: priced.applied === "bundle" ? BUNDLE_NAME : priced.applied === "coupon" ? `קוד ${code}` : "",
      ...(priced.applied === "coupon" ? { couponCode: code, couponKey: code } : {}),
      items: { create: priced.lines.map((l) => ({ productId: l.productId, name: l.name, variant: l.variant, qty: l.qty, unitPrice: l.unitPrice })) },
    },
    include: { items: true },
  });
  let order: Awaited<ReturnType<typeof create>>;
  try { order = await create(); }
  catch (e) {
    const raced = (e as { code?: string }).code === "P2002" ? await existing() : null;
    if (raced) return raced;
    if (code && (e as { code?: string; meta?: { target?: string[] } }).code === "P2002" && String((e as { meta?: { target?: string[] } }).meta?.target).includes("couponKey")) return badCoupon("הקוד כבר נוצל בהזמנה קודמת");
    throw e;
  }
  const orderPage = `/order/${order.number}?t=${order.token}`;

  if (cardcomConfig()) {
    try {
      const r = await createPayment(order);
      await addPaymentPage(order.id, r.lowProfileId);
      return NextResponse.json({ redirect: r.url, number: order.number, token: order.token });
    } catch (e) {
      console.error("[cardcom] create failed", e);
      return NextResponse.json({ redirect: orderPage + "&err=pay", number: order.number, token: order.token });
    }
  }
  // בלי סליקה מוגדרת: ההזמנה נשמרת כממתינה לתשלום, ומתאמים תשלום ידנית
  const items = order.items.map((i) => `- ${i.name}${i.variant ? ` (${i.variant})` : ""} × ${i.qty}`).join("\n");
  await Promise.all([
    sendMail({ to: order.email, subject: `קיבלנו את ההזמנה ${order.number}`, text: `שלום ${order.customerName},\n\nקיבלנו את ההזמנה ונחזור אליכם לתיאום תשלום.\n\n${items}\n\n${order.discount ? `הנחה: ${formatILS(order.discount)}-\n` : ""}סה״כ: ${formatILS(order.total)}\n${orderLink(order)}${mailFooter()}` }),
    sendMail({ to: process.env.ADMIN_EMAIL || "", subject: `הזמנה חדשה (ממתינה לתשלום): ${order.number}`, text: `${order.customerName} ${order.phone}\n${order.gift ? `אריזת מתנה. ברכה: ${order.giftNote || "ללא"}\n` : ""}${items}\nסה״כ: ${formatILS(order.total)}\n${siteUrl()}/admin/orders/${order.id}` }),
  ]);
  return NextResponse.json({ redirect: orderPage, number: order.number, token: order.token });
}
