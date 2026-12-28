"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/context/cart";
import { useToast } from "@/context/toast";
import { useWishlist } from "@/context/wishlist";
import { MAX_PER_ITEM } from "@/lib/config";
import type { Product } from "@/lib/types";
import { CartIcon, HeartIcon, MinusIcon, PlusIcon } from "./Icons";

export function QuantityStepper({
  value,
  max,
  onChange,
  small = false,
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
  small?: boolean;
}) {
  return (
    <div className={`stepper${small ? " stepper-sm" : ""}`}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        <MinusIcon size={16} />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <PlusIcon size={16} />
      </button>
    </div>
  );
}

export function AddToCartPanel({ product }: { product: Product }) {
  const router = useRouter();
  const cart = useCart();
  const wishlist = useWishlist();
  const toast = useToast();
  const [quantity, setQuantity] = useState(1);

  const inCart = cart.items.find((i) => i.productId === product.id)?.quantity ?? 0;
  const max = Math.max(0, Math.min(product.stock, MAX_PER_ITEM) - inCart);
  const soldOut = product.stock <= 0;
  const saved = wishlist.ready && wishlist.has(product.id);

  function add(goToCart: boolean) {
    if (!cart.add(product, quantity)) {
      toast.show("You already have all available stock in your cart", "info");
      return;
    }
    toast.show(`${quantity} × ${product.name} added to your cart`, "success", product.emoji);
    setQuantity(1);
    if (goToCart) router.push("/cart");
  }

  if (soldOut) {
    return (
      <div className="buy-box">
        <div className="stock-note stock-out">😢 Sold out for now, check back soon!</div>
        <button type="button" className="btn btn-outline btn-block" onClick={() => wishlist.toggle(product)}>
          <HeartIcon size={18} filled={saved} /> {saved ? "Saved to wishlist" : "Save to wishlist"}
        </button>
      </div>
    );
  }

  return (
    <div className="buy-box">
      <div className={`stock-note ${product.stock <= 5 ? "stock-low" : "stock-ok"}`}>
        {product.stock <= 5 ? `⏳ Hurry, only ${product.stock} left in stock!` : "✅ In stock and ready to ship"}
      </div>
      <div className="buy-row">
        <QuantityStepper value={Math.min(quantity, Math.max(1, max))} max={Math.max(1, max)} onChange={setQuantity} />
        <button type="button" className="btn btn-primary btn-lg grow" onClick={() => add(false)} disabled={max === 0}>
          <CartIcon size={20} /> {max === 0 ? "All in your cart" : "Add to cart"}
        </button>
        <button
          type="button"
          className={`icon-square${saved ? " active" : ""}`}
          onClick={() => {
            const added = wishlist.toggle(product);
            toast.show(added ? "Saved to your wishlist" : "Removed from your wishlist", "info", added ? "💖" : "💔");
          }}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          aria-pressed={saved}
        >
          <HeartIcon size={22} filled={saved} />
        </button>
      </div>
      <button type="button" className="btn btn-secondary btn-block" onClick={() => add(true)} disabled={max === 0}>
        Buy it now
      </button>
      {inCart > 0 && <p className="muted small">🛒 You have {inCart} in your cart.</p>}
    </div>
  );
}
