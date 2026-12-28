import { cookies } from "next/headers";

export const FLASH = "admin_flash";

/** הודעה חד-פעמית לדף הבא בניהול. לקרוא רק אחרי שהפעולה הצליחה. */
export function flash(message = "נשמר") {
  cookies().set(FLASH, `${Date.now()}|${message}`, { path: "/admin", maxAge: 30, sameSite: "lax" });
}
