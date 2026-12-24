"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";

export default function CartLink() {
  const { count } = useCart();
  return (
    <Link href="/cart" className="tool-link" aria-label={count > 0 ? `סל קניות, ${count} פריטים` : "סל קניות"}>
      סל <span className="cart-num" aria-hidden="true">{count}</span>
    </Link>
  );
}
