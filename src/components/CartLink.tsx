"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";

export default function CartLink() {
  const { count } = useCart();
  return (
    <Link href="/cart" className="tool-link">
      סל <span className="cart-num">{count}</span><span className="sr-only">{count === 1 ? " פריט בקניות" : " פריטים בקניות"}</span>
    </Link>
  );
}
