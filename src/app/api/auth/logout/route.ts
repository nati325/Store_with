import { NextResponse } from "next/server";
import { readCookie } from "@/lib/input";
import { CUSTOMER_COOKIE, endCustomerSession } from "@/lib/account";
import { siteUrl } from "@/lib/mail";

export async function POST(req: Request) {
  const from = req.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return new NextResponse("Forbidden", { status: 403 });
  await endCustomerSession(readCookie(req, CUSTOMER_COOKIE));
  const res = NextResponse.redirect(new URL("/", siteUrl()), 303);
  res.cookies.delete(CUSTOMER_COOKIE);
  return res;
}
