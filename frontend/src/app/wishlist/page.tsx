"use client";

import Link from "next/link";
import { ProductGrid } from "@/components/ProductGrid";
import { useWishlist } from "@/context/wishlist";

export default function WishlistPage() {
  const { items, ready } = useWishlist();

  if (!ready) {
    return (
      <div className="container">
        <div className="page-loading">
          <span className="loader-emoji">💖</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">
        My wishlist <span className="muted">({items.length})</span>
      </h1>
      {items.length === 0 ? (
        <div className="empty-state">
          <span className="empty-emoji wobble">💝</span>
          <h2>No favorites yet</h2>
          <p>Tap the heart on any toy to save it here for later, perfect for birthday and holiday lists!</p>
          <Link href="/shop" className="btn btn-primary">
            Find something special
          </Link>
        </div>
      ) : (
        <ProductGrid products={items} />
      )}
    </div>
  );
}
