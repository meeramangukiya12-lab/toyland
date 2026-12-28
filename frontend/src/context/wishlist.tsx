"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Product } from "@/lib/types";

const STORAGE_KEY = "toyland_wishlist";

interface WishlistContextValue {
  items: Product[];
  ready: boolean;
  has: (productId: string) => boolean;
  /** Adds or removes a toy. Returns true when it was added. */
  toggle: (product: Product) => boolean;
  remove: (productId: string) => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Product[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setItems(JSON.parse(saved) as Product[]);
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  const has = useCallback((productId: string) => items.some((p) => p.id === productId), [items]);

  const toggle = useCallback(
    (product: Product) => {
      const exists = items.some((p) => p.id === product.id);
      setItems((all) => (exists ? all.filter((p) => p.id !== product.id) : [product, ...all]));
      return !exists;
    },
    [items],
  );

  const remove = useCallback((productId: string) => setItems((all) => all.filter((p) => p.id !== productId)), []);

  const value = useMemo(() => ({ items, ready, has, toggle, remove }), [items, ready, has, toggle, remove]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside <WishlistProvider>");
  return ctx;
}
