"use client";
import { useEffect } from "react";
import { useCart } from "./CartProvider";
/** מרוקן את הסל אחרי תשלום שאושר. */
export default function ClearCart() { const { clear } = useCart(); useEffect(() => { clear(); }, []); return null; }
