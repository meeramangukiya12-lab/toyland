import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ConfirmDialog, ErrorNote, PageHeader, StatusBadge, Thumb } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { api, errorMessage } from "../lib/api";
import { ORDER_STATUSES, PAYMENT_LABELS, STATUS_LABELS, formatDate, formatPrice } from "../lib/format";
import type { Order, OrderStatus } from "../lib/types";
import { useApi } from "../lib/useApi";

const NEXT_STEP: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING: "PROCESSING",
  PROCESSING: "SHIPPED",
  SHIPPED: "DELIVERED",
};

export function OrderDetailPage() {
  const { id } = useParams();
  const { notify } = useToast();
  const { data, error, setData } = useApi<{ order: Order }>(`/api/orders/${id}`);
  const [saving, setSaving] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function setStatus(status: OrderStatus) {
    setSaving(true);
    try {
      const res = await api<{ order: Order }>(`/api/orders/${id}/status`, { method: "PATCH", body: { status } });
      setData(res);
      notify(`Order marked as ${STATUS_LABELS[status].toLowerCase()}`);
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setSaving(false);
      setConfirmCancel(false);
    }
  }

  if (error) {
    return (
      <>
        <PageHeader title="Order" />
        <ErrorNote message={error} />
        <Link to="/orders">← Back to orders</Link>
      </>
    );
  }
  if (!data) return <div className="loading">Loading order…</div>;

  const { order } = data;
  const next = NEXT_STEP[order.status];
  const cancelled = order.status === "CANCELLED";

  return (
    <>
      <Link to="/orders" className="back-link">
        ← All orders
      </Link>
      <PageHeader
        title={`Order #${order.orderNumber}`}
        subtitle={`Placed ${formatDate(order.createdAt, true)} · last updated ${formatDate(order.updatedAt, true)}`}
        actions={<StatusBadge status={order.status} />}
      />

      <div className="form-layout">
        <div className="stack">
          <section className="panel">
            <h2 className="panel-title">Items</h2>
            <ul className="line-items">
              {order.items.map((item) => (
                <li key={item.id}>
                  <Thumb emoji={item.emoji} color={item.color} image={item.image} />
                  <div>
                    {item.productId ? (
                      <Link to={`/products/${item.productId}`} className="strong-link">
                        {item.name}
                      </Link>
                    ) : (
                      <strong>{item.name}</strong>
                    )}
                    <div className="muted small">
                      {item.quantity} × {formatPrice(item.priceCents)}
                      {!item.productId && " · product deleted"}
                    </div>
                  </div>
                  <strong>{formatPrice(item.priceCents * item.quantity)}</strong>
                </li>
              ))}
            </ul>
            <dl className="totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatPrice(order.subtotalCents)}</dd>
              </div>
              <div>
                <dt>Shipping</dt>
                <dd>{order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents)}</dd>
              </div>
              <div className="grand">
                <dt>Total</dt>
                <dd>{formatPrice(order.totalCents)}</dd>
              </div>
            </dl>
          </section>

          {order.notes && (
            <section className="panel">
              <h2 className="panel-title">Customer notes</h2>
              <p className="note">{order.notes}</p>
            </section>
          )}
        </div>

        <aside className="stack">
          <section className="panel">
            <h2 className="panel-title">Fulfilment</h2>
            {cancelled ? (
              <p className="muted">This order was cancelled and its items were returned to stock.</p>
            ) : (
              <>
                {next && (
                  <button type="button" className="btn btn-primary btn-block" disabled={saving} onClick={() => setStatus(next)}>
                    Mark as {STATUS_LABELS[next].toLowerCase()}
                  </button>
                )}
                <label className="field">
                  <span>Or set status</span>
                  <select
                    className="input"
                    value={order.status}
                    disabled={saving}
                    onChange={(e) => {
                      const value = e.target.value as OrderStatus;
                      if (value === "CANCELLED") setConfirmCancel(true);
                      else setStatus(value);
                    }}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="btn btn-danger-ghost btn-block" disabled={saving} onClick={() => setConfirmCancel(true)}>
                  Cancel order
                </button>
              </>
            )}
          </section>

          <section className="panel">
            <h2 className="panel-title">Customer</h2>
            <p>
              <strong>{order.user.name}</strong>
              <br />
              <a href={`mailto:${order.user.email}`}>{order.user.email}</a>
            </p>
            <h3 className="panel-subtitle">Ship to</h3>
            <address className="address">
              {order.shippingName}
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
            <h3 className="panel-subtitle">Payment</h3>
            <p>{PAYMENT_LABELS[order.paymentMethod]}</p>
          </section>
        </aside>
      </div>

      {confirmCancel && (
        <ConfirmDialog
          title="Cancel this order?"
          message="The customer's items will be returned to stock. Cancelled orders can't be reopened."
          confirmLabel="Cancel order"
          busy={saving}
          onConfirm={() => setStatus("CANCELLED")}
          onCancel={() => setConfirmCancel(false)}
        />
      )}
    </>
  );
}
