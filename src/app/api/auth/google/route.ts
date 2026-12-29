import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { googleConfig } from "@/lib/account";
import { siteUrl } from "@/lib/mail";
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  const g = googleConfig();
  if (!g) return NextResponse.redirect(new URL("/account", siteUrl()));
  const state = randomBytes(16).toString("hex");
  const back = new URL(req.url).searchParams.get("back") ?? "";
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({ client_id: g.id, redirect_uri: `${siteUrl()}/api/auth/google/callback`, response_type: "code", scope: "openid email", state, prompt: "select_account" }).toString();
  const res = NextResponse.redirect(url);
  // רק נתיב פנימי, כדי שלא יהיה אפשר להפנות לאתר אחר
  res.cookies.set("g_state", `${state}|${/^\/(?!\/)[\w\-/?=&]*$/.test(back) ? back : "/account"}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/auth/google", maxAge: 600 });
  return res;
}
