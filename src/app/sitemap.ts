import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const products = await db.product.findMany({ where: { active: true }, select: { slug: true } });
  const collections = await db.collection.findMany({ where: { active: true }, select: { slug: true } });
  return [
    { url: base + "/" }, { url: base + "/shop" }, { url: base + "/size-guide" }, { url: base + "/contact" },
    ...["necklaces", "bead-bracelets", "leather-rope", "pendants-rings"].map((c) => ({ url: `${base}/shop?c=${c}` })),
    ...products.map((p) => ({ url: `${base}/products/${p.slug}` })),
    ...collections.map((c) => ({ url: `${base}/collections/${c.slug}` })),
  ];
}
