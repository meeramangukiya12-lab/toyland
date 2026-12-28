"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/context/auth";
import { CartProvider } from "@/context/cart";
import { ToastProvider } from "@/context/toast";
import { WishlistProvider } from "@/context/wishlist";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>{children}</WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
