"use client";

import Link from "next/link";
import { useCart } from "@/context/cart";
import { useToast } from "@/context/toast";
import { useWishlist } from "@/context/wishlist";
import { ageLabel, discountPercent, formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { CartIcon, HeartIcon } from "./Icons";
import { ProductArt } from "./ProductArt";
import { Stars } from "./Stars";

const NEW_WINDOW_MS = 1000 * 60 * 60 * 24 * 10;

export function ProductCard({ product }: { product: Product }) {
  const cart = useCart();
  const wishlist = useWishlist();
  const toast = useToast();

  const discount = discountPercent(product.priceCents, product.compareAtCents);
  const soldOut = product.stock <= 0;
  const isNew = Date.now() - new Date(product.createdAt).getTime() < NEW_WINDOW_MS;
  const saved = wishlist.ready && wishlist.has(product.id);

  function addToCart() {
    if (cart.add(product)) toast.show(`${product.name} added to your cart`, "success", product.emoji);
    else toast.show("You already have all available stock in your cart", "info");
  }

  function toggleWishlist() {
    const added = wishlist.toggle(product);
    toast.show(added ? "Saved to your wishlist" : "Removed from your wishlist", "info", added ? "💖" : "💔");
  }

  return (
    <article className="product-card">
      <Link href={`/product/${product.slug}`} className="product-card-art" aria-label={product.name}>
        <ProductArt emoji={product.emoji} color={product.color} image={product.images[0]} />
        <div className="product-badges">
          {soldOut && <span className="badge badge-dark">Sold out</span>}
          {!soldOut && discount > 0 && <span className="badge badge-pink">-{discount}%</span>}
          {!soldOut && isNew && <span className="badge badge-mint">New</span>}
          {!soldOut && product.stock <= 5 && <span className="badge badge-yellow">Only {product.stock} left</span>}
        </div>
      </Link>
      <button
        type="button"
        className={`wish-btn${saved ? " active" : ""}`}
        onClick={toggleWishlist}
        aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
        aria-pressed={saved}
      >
        <HeartIcon size={18} filled={saved} />
      </button>

      <div className="product-card-body">
        <div className="product-card-meta">
          <span>{product.category.name}</span>
          <span className="dot" aria-hidden>
            •
          </span>
          <span>{ageLabel(product.ageGroup)}</span>
        </div>
        <h3 className="product-card-title">
          <Link href={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        <div className="product-card-rating">
          <Stars rating={product.rating} size={14} />
          <span>({product.reviewCount})</span>
        </div>
        <div className="product-card-footer">
          <div className="price">
            <span className="price-now">{formatPrice(product.priceCents)}</span>
            {discount > 0 && <span className="price-was">{formatPrice(product.compareAtCents!)}</span>}
          </div>
          <button
            type="button"
            className="add-btn"
            onClick={addToCart}
            disabled={soldOut}
            aria-label={soldOut ? "Sold out" : `Add ${product.name} to cart`}
          >
            <CartIcon size={20} />
          </button>
        </div>
      </div>
    </article>
  );
}
