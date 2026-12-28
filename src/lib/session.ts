import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { db } from "./db";

export const SESSION_SECONDS = 60 * 60 * 12;
export const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

const sha = (s: string) => createHash("sha256").update(s).digest();
// הסיסמה היא חלק מהגיבוב, כך שהחלפתה מנתקת את כל הכניסות
const sessionId = (token: string) => sha(token + "\n" + (process.env.ADMIN_PASSWORD ?? "")).toString("hex");

/**
 * כניסה לניהול. המגבלה כוללת לכל הפונים יחד, כי כתובת הפונה ניתנת לזיוף.
 * הניסיון נרשם לפני הבדיקה, כדי שבקשות במקביל לא יעקפו את המגבלה.
 */
export async function attemptLogin(password: string): Promise<{ token: string } | "rate" | "wrong"> {
  await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - WINDOW_MS) } } });
  const attempt = await db.loginAttempt.create({ data: {} });
  if ((await db.loginAttempt.count({ where: { id: { lte: attempt.id } } })) > MAX_ATTEMPTS) {
    await db.loginAttempt.delete({ where: { id: attempt.id } }).catch(() => {});
    return "rate";
  }
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !timingSafeEqual(sha(password), sha(expected))) return "wrong";
  await db.loginAttempt.deleteMany({});
  await db.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const token = randomBytes(32).toString("hex");
  await db.adminSession.create({ data: { id: sessionId(token), expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000) } });
  return { token };
}

export async function validSession(token: string | undefined): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD || !token) return false;
  const s = await db.adminSession.findUnique({ where: { id: sessionId(token) } });
  return !!s && s.expiresAt > new Date();
}

export async function endSession(token: string | undefined) {
  if (token) await db.adminSession.deleteMany({ where: { id: sessionId(token) } });
}
