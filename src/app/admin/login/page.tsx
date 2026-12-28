import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE } from "@/lib/admin";
import { attemptLogin, SESSION_SECONDS } from "@/lib/session";

export const dynamic = "force-dynamic";

async function login(formData: FormData) {
  "use server";
  const r = await attemptLogin(String(formData.get("password") ?? ""));
  if (typeof r === "string") redirect(`/admin/login?error=${r === "rate" ? "rate" : "1"}`);
  cookies().set(ADMIN_COOKIE, r.token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/admin", maxAge: SESSION_SECONDS });
  redirect("/admin/orders");
}

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <form action={login} className="panel" style={{ maxWidth: 380, margin: "64px auto" }}>
      <h1 style={{ fontSize: "2rem" }}>כניסת מנהל</h1>
      <label htmlFor="password">סיסמה</label>
      <input id="password" autoComplete="current-password" type="password" name="password" required autoFocus />
      {searchParams.error && <p className="error" role="alert">{searchParams.error === "rate" ? "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות" : "סיסמה שגויה"}</p>}
      <p><button className="btn block">כניסה</button></p>
    </form>
  );
}
