"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ProductArt } from "@/components/ProductArt";
import { useAuth } from "@/context/auth";
import { useCart } from "@/context/cart";
import { useToast } from "@/context/toast";
import { api, errorMessage } from "@/lib/api";
import { FLAT_SHIPPING_CENTS, FREE_SHIPPING_CENTS } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import type { Order, PaymentMethod } from "@/lib/types";

const ADDRESS_KEY = "toyland_address";

interface Address {
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

const EMPTY: Address = { name: "", phone: "", line1: "", line2: "", city: "", state: "", postalCode: "", country: "United States" };

const PAYMENT_OPTIONS: { value: PaymentMethod; title: string; text: string; emoji: string }[] = [
  { value: "CASH_ON_DELIVERY", title: "Cash on delivery", text: "Pay in cash when your toys arrive.", emoji: "💵" },
  { value: "CARD_ON_DELIVERY", title: "Card on delivery", text: "Tap or swipe your card at the door.", emoji: "💳" },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { user, ready: authReady } = useAuth();
  const cart = useCart();
  const toast = useToast();
  const [address, setAddress] = useState<Address>(EMPTY);
  const [payment, setPayment] = useState<PaymentMethod>("CASH_ON_DELIVERY");
  const [giftWrap, setGiftWrap] = useState(false);
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(false);

  useEffect(() => {
    if (authReady && !user) router.replace("/login?next=/checkout");
  }, [authReady, user, router]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ADDRESS_KEY);
      if (saved) setAddress({ ...EMPTY, ...(JSON.parse(saved) as Partial<Address>) });
      else if (user) setAddress((a) => ({ ...a, name: a.name || user.name }));
    } catch {
      /* ignore broken saved address */
    }
  }, [user]);

  const update = (field: keyof Address) => (e: ChangeEvent<HTMLInputElement>) =>
    setAddress((a) => ({ ...a, [field]: e.target.value }));

  if (!authReady || !user || !cart.ready) {
    return (
      <div className="container">
        <div className="page-loading">
          <span className="loader-emoji">🎁</span>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0 && !placed) {
    return (
      <div className="container">
        <div className="empty-state">
          <span className="empty-emoji">🛒</span>
          <h2>Your cart is empty</h2>
          <p>Add some toys before heading to checkout.</p>
          <Link href="/shop" className="btn btn-primary">
            Browse toys
          </Link>
        </div>
      </div>
    );
  }

  const shipping = cart.subtotalCents >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;

  async function placeOrder(event: FormEvent) {
    event.preventDefault();
    setPlacing(true);
    try {
      const noteText = [giftWrap ? "🎁 Please gift wrap this order." : "", notes.trim()].filter(Boolean).join(" ");
      const { order } = await api<{ order: Order }>("/api/orders", {
        method: "POST",
        body: {
          items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          shipping: { ...address, line2: address.line2 || undefined },
          paymentMethod: payment,
          notes: noteText || undefined,
        },
      });
      window.localStorage.setItem(ADDRESS_KEY, JSON.stringify(address));
      setPlaced(true);
      cart.clear();
      router.push(`/orders/${order.id}?placed=1`);
    } catch (error) {
      toast.show(errorMessage(error), "error");
      setPlacing(false);
    }
  }

  return (
    <div className="container">
      <h1 className="page-title">Checkout</h1>
      <form className="checkout-layout" onSubmit={placeOrder}>
        <div className="checkout-main">
          <section className="card form-card">
            <h2>
              <span className="step">1</span> Delivery address
            </h2>
            <div className="form-grid">
              <label className="field span-2">
                <span>Full name</span>
                <input required value={address.name} onChange={update("name")} autoComplete="name" />
              </label>
              <label className="field">
                <span>Phone</span>
                <input required type="tel" value={address.phone} onChange={update("phone")} autoComplete="tel" />
              </label>
              <label className="field">
                <span>Country</span>
                <input required value={address.country} onChange={update("country")} autoComplete="country-name" />
              </label>
              <label className="field span-2">
                <span>Street address</span>
                <input required value={address.line1} onChange={update("line1")} autoComplete="address-line1" />
              </label>
              <label className="field span-2">
                <span>Apartment, suite, etc. (optional)</span>
                <input value={address.line2} onChange={update("line2")} autoComplete="address-line2" />
              </label>
              <label className="field">
                <span>City</span>
                <input required value={address.city} onChange={update("city")} autoComplete="address-level2" />
              </label>
              <label className="field">
                <span>State / Province</span>
                <input required value={address.state} onChange={update("state")} autoComplete="address-level1" />
              </label>
              <label className="field">
                <span>Postal code</span>
                <input required value={address.postalCode} onChange={update("postalCode")} autoComplete="postal-code" />
              </label>
            </div>
          </section>

          <section className="card form-card">
            <h2>
              <span className="step">2</span> Payment
            </h2>
            <div className="payment-options">
              {PAYMENT_OPTIONS.map((opt) => (
                <label key={opt.value} className={`payment-option${payment === opt.value ? " active" : ""}`}>
                  <input
                    type="radio"
                    name="payment"
                    value={opt.value}
                    checked={payment === opt.value}
                    onChange={() => setPayment(opt.value)}
                  />
                  <span className="payment-emoji">{opt.emoji}</span>
                  <span>
                    <strong>{opt.title}</strong>
                    <small>{opt.text}</small>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="card form-card">
            <h2>
              <span className="step">3</span> Extras
            </h2>
            <label className="toggle-row">
              <input type="checkbox" checked={giftWrap} onChange={(e) => setGiftWrap(e.target.checked)} />
              <span className="toggle" aria-hidden />
              🎁 Gift wrap my order (free)
            </label>
            <label className="field">
              <span>Order notes (optional)</span>
              <textarea
                rows={3}
                maxLength={400}
                placeholder="A birthday message, delivery instructions…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
          </section>
        </div>

        <aside className="summary card">
          <h2>Your order</h2>
          <ul className="mini-items">
            {cart.items.map((item) => (
              <li key={item.productId}>
                <span className="mini-thumb">
                  <ProductArt emoji={item.emoji} color={item.color} image={item.image} size="sm" />
                  <span className="mini-qty">{item.quantity}</span>
                </span>
                <span className="mini-name">{item.name}</span>
                <strong>{formatPrice(item.priceCents * item.quantity)}</strong>
              </li>
            ))}
          </ul>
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
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={placing}>
            {placing ? "Placing your order…" : `Place order · ${formatPrice(cart.subtotalCents + shipping)}`}
          </button>
          <p className="secure-note">Final prices are confirmed by our store when you place the order.</p>
        </aside>
      </form>
    </div>
  );
}
