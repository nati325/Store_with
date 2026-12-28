import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { validSession } from "./session";

export const ADMIN_COOKIE = "admin_session";

export const isAdmin = () => validSession(cookies().get(ADMIN_COOKIE)?.value);

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
