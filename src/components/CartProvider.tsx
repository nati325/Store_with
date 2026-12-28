"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type CartLine = { productId: number; slug: string; name: string; variant: string; qty: number; imageUrl?: string };
export const lineKey = (l: { productId: number; variant: string }) => `${l.productId}|${l.variant}`;
type Ctx = {
  lines: CartLine[];
  ready: boolean; // הסל נטען מהדפדפן
  count: number;
  add: (l: CartLine) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  replace: (ls: CartLine[]) => void;
};
const CartCtx = createContext<Ctx | null>(null);
const KEY = "shoresh-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setLines(JSON.parse(raw).filter((l: CartLine) => l && typeof l.productId === "number")); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch {} }, [lines, ready]);

  const value: Ctx = {
    lines,
    ready,
    count: lines.reduce((s, l) => s + l.qty, 0),
    add: (l) => setLines((cur) => {
      const ex = cur.find((x) => lineKey(x) === lineKey(l));
      return ex ? cur.map((x) => (lineKey(x) === lineKey(l) ? { ...x, qty: Math.min(20, x.qty + l.qty) } : x)) : [...cur, l];
    }),
    setQty: (key, qty) => setLines((cur) => cur.map((x) => (lineKey(x) === key ? { ...x, qty } : x))),
    remove: (key) => setLines((cur) => cur.filter((x) => lineKey(x) !== key)),
    clear: () => { try { localStorage.removeItem(KEY); } catch {} setLines([]); },
    replace: (ls) => setLines(ls),
  };
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
