/**
 * חיבור ל-Cardcom (API v11) לפי המפרט הרשמי: https://secure.cardcom.solutions/swagger/v11/swagger.json
 * זרימה: LowProfile/Create יוצר דף תשלום מאובטח, הלקוח משלם אצל Cardcom,
 * ואנחנו מאמתים את התשלום בשרת מול LowProfile/GetLpResult (לא סומכים על ה-webhook לבד).
 */
import { db } from "./db";
import { sendMail, siteUrl } from "./mail";
import { formatILS } from "./pricing";
import { orderLink } from "./orderMail";

export type CardcomConfig = { terminal: number; apiName: string; base: string; docType: string };

export function cardcomConfig(): CardcomConfig | null {
  const terminal = parseInt(process.env.CARDCOM_TERMINAL || "", 10);
  const apiName = process.env.CARDCOM_API_NAME || "";
  if (!(terminal > 0) || !apiName) return null;
  return {
    terminal,
    apiName,
    base: (process.env.CARDCOM_BASE || "https://secure.cardcom.solutions").replace(/\/$/, ""),
    docType: process.env.CARDCOM_DOC_TYPE ?? "TaxInvoiceAndReceipt",
  };
}

type OrderLike = {
  number: string; token: string; customerName: string; email: string; phone: string; address: string; city: string;
  total: number; shipping: number; discount?: number; items: { name: string; variant: string; qty: number; unitPrice: number }[];
};

/** שורות המסמך. המחירים כבר כוללים מע״מ, וסכום השורות שווה בדיוק לסכום החיוב. */
export function documentLines(o: Pick<OrderLike, "items" | "shipping" | "discount">) {
  const lines = o.items.map((i) => ({ Description: i.variant ? `${i.name} (${i.variant})` : i.name, Quantity: i.qty, UnitCost: i.unitPrice / 100, TotalLineCost: (i.unitPrice * i.qty) / 100 }));
  if (o.discount) {
    // בלי שורה שלילית: ההנחה מתחלקת בין שורות המוצרים, והשארית בשורה האחרונה
    const gross = o.items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
    let left = o.discount;
    lines.forEach((l, n) => {
      const full = o.items[n].unitPrice * o.items[n].qty;
      const cut = n === lines.length - 1 ? left : Math.round((o.discount! * full) / gross);
      left -= cut;
      const net = (full - cut) / 100;
      Object.assign(l, { Description: `${l.Description} × ${l.Quantity} (אחרי הנחה)`, Quantity: 1, UnitCost: net, TotalLineCost: net });
    });
  }
  if (o.shipping > 0) lines.push({ Description: "משלוח", Quantity: 1, UnitCost: o.shipping / 100, TotalLineCost: o.shipping / 100 });
  return lines;
}

export function buildCreateBody(o: OrderLike, cfg: CardcomConfig, site: string) {
  const back = `${site}/order/${o.number}?t=${o.token}`;
  return {
    TerminalNumber: cfg.terminal,
    ApiName: cfg.apiName,
    Operation: "ChargeOnly",
    ReturnValue: o.number,
    Amount: o.total / 100,
    ISOCoinId: 1,
    Language: "he",
    ProductName: `הזמנה ${o.number}`,
    SuccessRedirectUrl: `${back}&paid=1`,
    FailedRedirectUrl: `${back}&paid=0`,
    CancelRedirectUrl: `${back}&paid=0`,
    WebHookUrl: `${site}/api/webhooks/cardcom`,
    UIDefinition: { CardOwnerNameValue: o.customerName, CardOwnerEmailValue: o.email, CardOwnerPhoneValue: o.phone, IsCardOwnerEmailRequired: true },
    ...(cfg.docType
      ? {
          Document: {
            DocumentTypeToCreate: cfg.docType,
            Name: o.customerName,
            Email: o.email,
            IsSendByEmail: true,
            Phone: o.phone,
            AddressLine1: o.address,
            City: o.city,
            Comments: `הזמנה ${o.number}`,
            Products: documentLines(o),
          },
        }
      : {}),
  };
}

async function call<T>(cfg: CardcomConfig, path: string, body: unknown): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(`${cfg.base}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!res.ok) throw new Error(`Cardcom HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

export async function createPayment(o: OrderLike): Promise<{ url: string; lowProfileId: string }> {
  const cfg = cardcomConfig();
  if (!cfg) throw new Error("Cardcom לא מוגדר");
  const r = await call<{ ResponseCode: number; Description?: string; LowProfileId?: string; Url?: string }>(cfg, "/api/v11/LowProfile/Create", buildCreateBody(o, cfg, siteUrl()));
  if (r.ResponseCode !== 0 || !r.Url || !r.LowProfileId) throw new Error(`Cardcom Create נכשל: ${r.ResponseCode} ${r.Description ?? ""}`);
  return { url: r.Url, lowProfileId: r.LowProfileId };
}

export async function getResult(lowProfileId: string) {
  const cfg = cardcomConfig();
  if (!cfg) throw new Error("Cardcom לא מוגדר");
  return call<any>(cfg, "/api/v11/LowProfile/GetLpResult", { TerminalNumber: cfg.terminal, ApiName: cfg.apiName, LowProfileId: lowProfileId });
}

export type Verified = { ok: true; amount: number; invoiceUrl: string; invoiceNo: string } | { ok: false; reason: string };

/** בודק שהתשלום באמת הושלם, שייך להזמנה הזו, ובסכום המדויק שלה. */
export function verifyResult(r: any, o: { number: string; total: number }): Verified {
  if (!r || r.ResponseCode !== 0) return { ok: false, reason: `ResponseCode ${r?.ResponseCode}` };
  const t = r.TranzactionInfo;
  if (!t || t.ResponseCode !== 0) return { ok: false, reason: "no successful transaction" };
  if (r.ReturnValue !== o.number) return { ok: false, reason: "order mismatch" };
  if (typeof t.Amount !== "number" || Math.round(t.Amount * 100) !== o.total) return { ok: false, reason: "amount mismatch" };
  if (t.CoinId !== undefined && t.CoinId !== null && t.CoinId !== 1) return { ok: false, reason: "currency mismatch" };
  const d = r.DocumentInfo;
  return { ok: true, amount: o.total, invoiceUrl: String(d?.DocumentUrl || t.DocumentUrl || ""), invoiceNo: String(d?.DocumentNumber ?? t.DocumentNumber ?? "") };
}

export const FLAG_DOUBLE = "חיוב כפול: התקבלו שני תשלומים. יש לבדוק ולזכות אחד.";
export const FLAG_MANUAL = "ההזמנה סומנה כשולמה ידנית, והתקבל גם תשלום בכרטיס. בדקו אם זה אותו תשלום לפני זיכוי.";
export const FLAG_CANCELLED = "התקבל תשלום על הזמנה מבוטלת. יש לזכות את הלקוח או לשחזר את ההזמנה.";

/** שומר דף תשלום חדש בלי לדרוס את הקודמים (לקוח יכול לשלם גם בלשונית ישנה). */
export async function addPaymentPage(orderId: number, lowProfileId: string) {
  await db.$executeRaw`UPDATE "Order" SET "lowProfileId" = ${lowProfileId}, "payIds" = "payIds" || ${lowProfileId + ","} WHERE "id" = ${orderId}`;
}

export const orderByPaymentPage = (id: string) => db.order.findFirst({ where: { OR: [{ lowProfileId: id }, { payIds: { contains: id + "," } }] }, select: { id: true } });

export const HANDLED = "טופל: ";

async function flagOrder(o: { id: number; number: string }, flag: string) {
  const r = await db.order.updateMany({ where: { id: o.id, NOT: { OR: [{ flag }, { flag: HANDLED + flag }] } }, data: { flag } });
  if (r.count) await sendMail({ to: process.env.ADMIN_EMAIL || "", subject: `דורש טיפול: הזמנה ${o.number}`, text: `${flag}\n${siteUrl()}/admin/orders/${o.id}` });
}

/**
 * מאמת מול Cardcom ומעדכן את ההזמנה אם שולמה. בטוח להרצה חוזרת, ושולח התראות פעם אחת בלבד.
 * עם lowProfileId בודקים רק את הדף הזה (webhook), אחרת את כל הדפים שנפתחו להזמנה.
 */
export async function syncPayment(orderId: number, lowProfileId?: string): Promise<"paid" | "pending" | "unconfigured" | "error"> {
  if (!cardcomConfig()) return "unconfigured";
  const o = await db.order.findUnique({ where: { id: orderId } });
  if (!o) return "pending";
  const ids = lowProfileId ? [lowProfileId] : [...new Set([o.lowProfileId, ...o.payIds.split(",")].filter(Boolean))];
  let paid = !!o.paidAt, failed = false;
  for (const id of ids) {
    if (paid && id === o.paidLpId) continue;
    let v: Verified;
    try {
      v = verifyResult(await getResult(id), o);
    } catch (e) {
      console.error("[cardcom] verify failed", e);
      failed = true;
      continue;
    }
    if (v.ok) { await recordPayment(o, id, v); paid = true; }
  }
  return failed ? "error" : paid ? "paid" : "pending";
}

async function recordPayment(o: { id: number; number: string; token: string; email: string; customerName: string }, lpId: string, v: Extract<Verified, { ok: true }>) {
  // רישום התשלום ועדכון הסטטוס בטרנזקציה אחת, כדי שאף קורא לא יראה מצב ביניים (webhook וחזרת הדפדפן רצים במקביל)
  const [first, toPaid] = await db.$transaction([
    db.order.updateMany({ where: { id: o.id, paidAt: null }, data: { paidAt: new Date(), paidAmount: v.amount, paidLpId: lpId, invoiceUrl: v.invoiceUrl, invoiceNo: v.invoiceNo } }),
    db.order.updateMany({ where: { id: o.id, status: "PENDING_PAYMENT" }, data: { status: "PAID" } }),
  ]);
  if (first.count === 0) {
    const cur = await db.order.findUnique({ where: { id: o.id }, select: { paidLpId: true } });
    // paidLpId ריק = סומן ידנית בניהול
    if (cur && cur.paidLpId !== lpId) await flagOrder(o, cur.paidLpId ? FLAG_DOUBLE : FLAG_MANUAL);
    return;
  }
  if (toPaid.count === 0) {
    const cur = await db.order.findUnique({ where: { id: o.id }, select: { status: true } });
    if (cur?.status === "CANCELLED") return flagOrder(o, FLAG_CANCELLED);
  }
  await Promise.all([
    sendMail({ to: o.email, subject: `תודה! ההזמנה ${o.number} התקבלה`, text: `שלום ${o.customerName},\n\nהתשלום בסך ${formatILS(v.amount)} התקבל, וההזמנה בהכנה.${v.invoiceUrl ? `\nהחשבונית: ${v.invoiceUrl}` : ""}\n\nפרטי ההזמנה: ${orderLink(o)}` }),
    sendMail({ to: process.env.ADMIN_EMAIL || "", subject: `הזמנה חדשה ששולמה: ${o.number} (${o.customerName})`, text: `${formatILS(v.amount)} שולמו בכרטיס אשראי.\n${siteUrl()}/admin/orders/${o.id}` }),
  ]);
}
