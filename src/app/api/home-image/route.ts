import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const phone = new URL(req.url).searchParams.get("s") === "phone";
  const c = await db.homeContent.findUnique({ where: { id: 1 }, select: { image: true, imagePhone: phone } });
  const data = (phone && c?.imagePhone) || c?.image;
  if (!data) return new Response("Not found", { status: 404 });
  // הכתובת כוללת גרסה (?v=), ולכן אפשר לשמור במטמון לתמיד
  return new Response(new Uint8Array(data), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}
