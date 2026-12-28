"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { QuantityStepper } from "@/components/AddToCartPanel";
import { ArrowRightIcon, TrashIcon } from "@/components/Icons";
import { ProductArt } from "@/components/ProductArt";
import { useCart } from "@/context/cart";
import { api } from "@/lib/api";
import { FLAT_SHIPPING_CENTS, FREE_SHIPPING_CENTS, MAX_PER_ITEM } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import type { Paginated, Product } from "@/lib/types";

export default function CartPage() {
  const cart = useCart();
  const synced = useRef(false);

  // Refresh prices and stock once, so the cart always reflects the latest catalogue.
  useEffect(() => {
    if (!cart.ready || synced.current || cart.items.length === 0) return;
    synced.current = true;
    const ids = cart.items.map((i) => i.productId).join(",");
    api<Paginated<Product>>(`/api/products?ids=${encodeURIComponent(ids)}&limit=100`)
      .then((res) => cart.sync(res.items))
      .catch(() => undefined);
  }, [cart]);

  if (!cart.ready) {
    return (
      <div className="container">
        <div className="page-loading">
          <span className="loader-emoji">🛒</span>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="container">
        <div className="empty-state">
          <span className="empty-emoji wobble">🧸</span>
          <h2>Your cart is feeling a little lonely</h2>
          <p>Fill it up with cuddly friends, building sets and big adventures.</p>
          <Link href="/shop" className="btn btn-primary btn-lg">
            Start shopping <ArrowRightIcon size={20} />
          </Link>
        </div>
      </div>
    );
  }

  const shipping = cart.subtotalCents >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;
  const remaining = Math.max(0, FREE_SHIPPING_CENTS - cart.subtotalCents);
  const progress = Math.min(100, (cart.subtotalCents / FREE_SHIPPING_CENTS) * 100);
  const unavailable = cart.items.filter((i) => i.stock <= 0);

  return (
    <div className="container">
      <h1 className="page-title">
        Your cart <span className="muted">({cart.count} item{cart.count === 1 ? "" : "s"})</span>
      </h1>

      <div className="cart-layout">
        <div className="cart-items card">
          {cart.items.map((item) => (
            <div key={item.productId} className={`cart-row${item.stock <= 0 ? " unavailable" : ""}`}>
              <Link href={`/product/${item.slug}`} className="cart-thumb">
                <ProductArt emoji={item.emoji} color={item.color} image={item.image} size="sm" />
              </Link>
              <div className="cart-row-info">
                <Link href={`/product/${item.slug}`} className="cart-row-name">
                  {item.name}
                </Link>
                <span className="muted small">{formatPrice(item.priceCents)} each</span>
                {item.stock <= 0 ? (
                  <span className="stock-tag out">Sold out, please remove</span>
                ) : item.stock <= 5 ? (
                  <span className="stock-tag low">Only {item.stock} left</span>
                ) : null}
              </div>
              <QuantityStepper
                small
                value={item.quantity}
                max={Math.max(1, Math.min(item.stock, MAX_PER_ITEM))}
                onChange={(q) => cart.setQuantity(item.productId, q)}
              />
              <strong className="cart-row-total">{formatPrice(item.priceCents * item.quantity)}</strong>
              <button type="button" className="remove-btn" onClick={() => cart.remove(item.productId)} aria-label={`Remove ${item.name}`}>
                <TrashIcon size={18} />
              </button>
            </div>
          ))}
          <div className="cart-items-footer">
            <Link href="/shop" className="link-btn">
              ← Keep shopping
            </Link>
            <button type="button" className="link-btn danger" onClick={cart.clear}>
              Empty cart
            </button>
          </div>
        </div>

        <aside className="summary card">
          <h2>Order summary</h2>
          <div className="ship-progress">
            <p>
              {remaining > 0 ? (
                <>
                  You&apos;re <strong>{formatPrice(remaining)}</strong> away from <strong>free shipping</strong>! 🚚
                </>
              ) : (
                <>🎉 Woohoo! You&apos;ve unlocked <strong>free shipping</strong>.</>
              )}
            </p>
            <div className="progress">
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>
          <dl className="summary-lines">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatPrice(cart.subtotalCents)}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>{shipping === 0 ? <span className="free">FREE</span> : formatPrice(shipping)}</dd>
            </div>
            <div className="summary-total">
              <dt>Total</dt>
              <dd>{formatPrice(cart.subtotalCents + shipping)}</dd>
            </div>
          </dl>
          {unavailable.length > 0 && (
            <p className="alert alert-warn small">Please remove sold-out toys before checking out.</p>
          )}
          {unavailable.length > 0 ? (
            <span className="btn btn-primary btn-lg btn-block" aria-disabled="true" style={{ opacity: 0.55 }}>
              Checkout
            </span>
          ) : (
            <Link href="/checkout" className="btn btn-primary btn-lg btn-block">
              Checkout <ArrowRightIcon size={20} />
            </Link>
          )}
          <p className="secure-note">🔒 Secure checkout · Pay on delivery</p>
        </aside>
      </div>
    </div>
  );
}
