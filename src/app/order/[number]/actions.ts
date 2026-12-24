"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { tokenOk } from "@/lib/orderMail";
import { allow } from "@/lib/ratelimit";
import { cardcomConfig, createPayment } from "@/lib/cardcom";

/** ניסיון תשלום חוזר להזמנה שעדיין לא שולמה. */
export async function retryPayment(fd: FormData) {
  const number = String(fd.get("number") ?? ""), token = String(fd.get("token") ?? "");
  const o = await db.order.findUnique({ where: { number }, include: { items: true } });
  if (!o || !tokenOk(token, o.token)) redirect("/");
  const back = `/order/${number}?t=${token}`;
  if (!cardcomConfig() || o.status !== "PENDING_PAYMENT" || o.paidAt) redirect(back);
  if (!allow("pay:" + number, 10, 60 * 60 * 1000)) redirect(back + "&err=pay");
  let url = "";
  try { const r = await createPayment(o); await db.order.update({ where: { id: o.id }, data: { lowProfileId: r.lowProfileId } }); url = r.url; }
  catch (e) { console.error("[cardcom] retry failed", e); redirect(back + "&err=pay"); }
  redirect(url);
}
