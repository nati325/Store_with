import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export async function GET() {
  const c = await db.homeContent.findUnique({ where: { id: 1 }, select: { image: true } });
  if (!c?.image) return new Response("Not found", { status: 404 });
  // הכתובת כוללת גרסה (?v=), ולכן אפשר לשמור במטמון לתמיד
  return new Response(new Uint8Array(c.image), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}
