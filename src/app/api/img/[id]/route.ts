import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id);
  const img = Number.isInteger(id) && id > 0 && id < 2 ** 31 ? await db.productImage.findUnique({ where: { id } }) : null;
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), { headers: { "content-type": img.mime, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}
