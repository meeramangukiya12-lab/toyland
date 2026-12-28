"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductArt } from "@/components/ProductArt";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/auth";
import { useToast } from "@/context/toast";
import { api, errorMessage } from "@/lib/api";
import { PAYMENT_LABELS, STATUS_META, formatDate, formatPrice } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

const STEPS: OrderStatus[] = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED"];

export function OrderView({ id, justPlaced }: { id: string; justPlaced: boolean }) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const toast = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (ready && !user) router.replace(`/login?next=/orders/${id}`);
  }, [ready, user, id, router]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    api<{ order: Order }>(`/api/orders/${id}`)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(errorMessage(err)));
  }, [id, userId]);

  async function cancel() {
    if (!window.confirm("Cancel this order? The toys will go back on the shelf.")) return;
    setCancelling(true);
    try {
      const res = await api<{ order: Order }>(`/api/orders/${id}/cancel`, { method: "POST" });
      setOrder(res.order);
      toast.show("Your order was cancelled", "info", "🗑️");
    } catch (err) {
      toast.show(errorMessage(err), "error");
    } finally {
      setCancelling(false);
    }
  }

  if (error) {
    return (
      <div className="container">
        <div className="empty-state">
          <span className="empty-emoji">🔍</span>
          <h2>We couldn&apos;t find that order</h2>
          <p>{error}</p>
          <Link href="/account" className="btn btn-primary">
            Back to my orders
          </Link>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container">
        <div className="page-loading">
          <span className="loader-emoji">📦</span>
        </div>
      </div>
    );
  }

  const currentStep = STEPS.indexOf(order.status);
  const cancelled = order.status === "CANCELLED";

  return (
    <div className="container">
      {justPlaced && !cancelled && (
        <div className="success-banner">
          <span className="success-emoji" aria-hidden>
            🎉
          </span>
          <div>
            <h1>Thank you for your order!</h1>
            <p>
              We&apos;re getting your toys ready. Your order number is <strong>#{order.orderNumber}</strong>.
            </p>
          </div>
          <span className="confetti-burst" aria-hidden>
            {["🎈", "⭐", "🎊", "🧸", "✨"].map((e, i) => (
              <span key={i} style={{ animationDelay: `${i * 0.15}s` }}>
                {e}
              </span>
            ))}
          </span>
        </div>
      )}

      <div className="order-head">
        <div>
          <Link href="/account" className="link-btn">
            ← My orders
          </Link>
          <h1 className="page-title">Order #{order.orderNumber}</h1>
          <p className="muted">Placed on {formatDate(order.createdAt, true)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {!cancelled ? (
        <ol className="tracker card">
          {STEPS.map((step, i) => (
            <li key={step} className={i < currentStep ? "done" : i === currentStep ? "current" : ""}>
              <span className="tracker-dot">{STATUS_META[step].emoji}</span>
              <span className="tracker-label">{STATUS_META[step].label}</span>
            </li>
          ))}
        </ol>
      ) : (
        <div className="alert alert-muted">This order was cancelled. Any items have been returned to stock.</div>
      )}

      <div className="order-layout">
        <section className="card">
          <h2>Items</h2>
          <ul className="order-items">
            {order.items.map((item) => (
              <li key={item.id}>
                <ProductArt emoji={item.emoji} color={item.color} image={item.image} size="sm" />
                <div>
                  <strong>{item.name}</strong>
                  <span className="muted small">
                    {item.quantity} × {formatPrice(item.priceCents)}
                  </span>
                </div>
                <strong>{formatPrice(item.priceCents * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <dl className="summary-lines">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatPrice(order.subtotalCents)}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>{order.shippingCents === 0 ? <span className="free">FREE</span> : formatPrice(order.shippingCents)}</dd>
            </div>
            <div className="summary-total">
              <dt>Total</dt>
              <dd>{formatPrice(order.totalCents)}</dd>
            </div>
          </dl>
        </section>

        <aside className="stack">
          <section className="card">
            <h3>🏠 Delivering to</h3>
            <address className="address">
              <strong>{order.shippingName}</strong>
              <br />
              {order.shippingLine1}
              {order.shippingLine2 && (
                <>
                  <br />
                  {order.shippingLine2}
                </>
              )}
              <br />
              {order.shippingCity}, {order.shippingState} {order.shippingPostalCode}
              <br />
              {order.shippingCountry}
              <br />
              📞 {order.shippingPhone}
            </address>
          </section>
          <section className="card">
            <h3>💳 Payment</h3>
            <p>{PAYMENT_LABELS[order.paymentMethod]}</p>
            {order.notes && (
              <>
                <h3>📝 Notes</h3>
                <p>{order.notes}</p>
              </>
            )}
          </section>
          {order.status === "PENDING" && (
            <button type="button" className="btn btn-outline btn-block danger" onClick={cancel} disabled={cancelling}>
              {cancelling ? "Cancelling…" : "Cancel order"}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
