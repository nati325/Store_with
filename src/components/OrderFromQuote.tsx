"use client";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";

/** טוען את פריטי ההצעה לעגלה ועובר להזמנה. */
export default function OrderFromQuote({ items }: { items: { productId: number; slug: string; name: string; qty: number }[] }) {
  const { lines, remove, add } = useCart();
  const router = useRouter();
  return (
    <button className="btn" onClick={() => { lines.forEach((l) => remove(l.productId)); items.forEach((i) => add(i)); router.push("/cart"); }}>
      מאשרים, להזמנה »
    </button>
  );
}
