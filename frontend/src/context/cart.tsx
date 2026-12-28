"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { MAX_PER_ITEM } from "@/lib/config";
import type { Product } from "@/lib/types";

const STORAGE_KEY = "toyland_cart";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  emoji: string;
  color: string;
  image: string | null;
  stock: number;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  /** False until the saved cart has been loaded from this browser. */
  ready: boolean;
  count: number;
  subtotalCents: number;
  /** Adds toys to the cart. Returns false when stock doesn't allow adding more. */
  add: (product: Product, quantity?: number) => boolean;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  /** Refreshes prices and stock from the latest product data. Missing products are marked sold out. */
  sync: (latest: Product[]) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function toItem(product: Product, quantity: number): CartItem {
  return {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    priceCents: product.priceCents,
    emoji: product.emoji,
    color: product.color,
    image: product.images[0] ?? null,
    stock: product.stock,
    quantity,
  };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setItems(JSON.parse(saved) as CartItem[]);
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  const add = useCallback(
    (product: Product, quantity = 1) => {
      const current = items.find((i) => i.productId === product.id)?.quantity ?? 0;
      const next = Math.min(current + quantity, product.stock, MAX_PER_ITEM);
      if (next <= current) return false;
      setItems((all) =>
        all.some((i) => i.productId === product.id)
          ? all.map((i) => (i.productId === product.id ? toItem(product, next) : i))
          : [...all, toItem(product, next)],
      );
      return true;
    },
    [items],
  );

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((all) =>
      all.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock, MAX_PER_ITEM)) } : i,
      ),
    );
  }, []);

  const remove = useCallback((productId: string) => setItems((all) => all.filter((i) => i.productId !== productId)), []);
  const clear = useCallback(() => setItems([]), []);

  const sync = useCallback((latest: Product[]) => {
    const byId = new Map(latest.map((p) => [p.id, p]));
    setItems((all) =>
      all.map((item) => {
        const product = byId.get(item.productId);
        if (!product) return { ...item, stock: 0 };
        const quantity = product.stock > 0 ? Math.min(item.quantity, product.stock) : item.quantity;
        return { ...toItem(product, quantity) };
      }),
    );
  }, []);

  const value = useMemo(() => {
    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);
    return { items, ready, count, subtotalCents, add, setQuantity, remove, clear, sync };
  }, [items, ready, add, setQuantity, remove, clear, sync]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
