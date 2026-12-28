"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE } from "@/lib/admin";
import { endSession } from "@/lib/session";

export async function logout() {
  await endSession(cookies().get(ADMIN_COOKIE)?.value);
  cookies().set(ADMIN_COOKIE, "", { path: "/admin", maxAge: 0 });
  redirect("/admin/login");
}
