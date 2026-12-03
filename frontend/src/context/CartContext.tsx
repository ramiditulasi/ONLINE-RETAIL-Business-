'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export interface CartLine {
  variantId: string; productId: string; name: string; size: string;
  price: number; image: string | null; quantity: number; maxStock: number;
}
interface Ctx {
  lines: CartLine[]; count: number; total: number;
  add: (l: Omit<CartLine, 'quantity'>, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
}
const CartCtx = createContext<Ctx>(null as any);
export const useCart = () => useContext(CartCtx);
const KEY = 'cart.v1';

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setLines(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch {}
  }, [lines, ready]);

  const add: Ctx['add'] = (l, qty = 1) =>
    setLines((cur) => {
      const ex = cur.find((c) => c.variantId === l.variantId);
      if (ex) return cur.map((c) => c === ex ? { ...c, maxStock: l.maxStock, quantity: Math.min(c.quantity + qty, l.maxStock, 10) } : c);
      return [...cur, { ...l, quantity: Math.min(qty, l.maxStock, 10) }];
    });
  const setQty = (id: string, qty: number) =>
    setLines((cur) => cur.map((c) => c.variantId === id ? { ...c, quantity: Math.max(1, Math.min(qty, c.maxStock, 10)) } : c));
  const remove = (id: string) => setLines((cur) => cur.filter((c) => c.variantId !== id));
  const clear = () => setLines([]);

  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const total = lines.reduce((n, l) => n + l.quantity * l.price, 0);
  return <CartCtx.Provider value={{ lines, count, total, add, setQty, remove, clear }}>{children}</CartCtx.Provider>;
}
