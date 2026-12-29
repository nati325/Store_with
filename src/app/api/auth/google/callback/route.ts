import { NextResponse } from "next/server";
import { readCookie } from "@/lib/input";
import { cookieOptions, createSession, CUSTOMER_COOKIE, googleClaims, googleConfig, googleSignIn } from "@/lib/account";
import { siteUrl } from "@/lib/mail";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const g = googleConfig();
  const q = new URL(req.url).searchParams;
  let saved = "";
  try { saved = decodeURIComponent(readCookie(req, "g_state") ?? ""); } catch {}
  const [state, back] = saved.split("|");
  const failed = () => NextResponse.redirect(new URL("/account?error=google", siteUrl()));
  if (!g || !state || q.get("state") !== state || !q.get("code")) return failed();
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code: q.get("code")!, client_id: g.id, client_secret: g.secret, redirect_uri: `${siteUrl()}/api/auth/google/callback`, grant_type: "authorization_code" }),
  }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  const claims = r && typeof r.id_token === "string" ? googleClaims(r.id_token, g.id) : null;
  if (!claims) return failed();
  const c = await googleSignIn(claims);
  const res = NextResponse.redirect(new URL(back || "/account", siteUrl()));
  res.cookies.set(CUSTOMER_COOKIE, await createSession(c.id), cookieOptions);
  res.cookies.set("g_state", "", { path: "/api/auth/google", maxAge: 0 });
  return res;
}
