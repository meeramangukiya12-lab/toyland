import { Link } from "react-router-dom";
import { RevenueChart, StatusBars } from "../components/charts";
import { ErrorNote, PageHeader, StatusBadge, Thumb } from "../components/ui";
import { formatCompactPrice, formatDate, formatNumber, formatPrice } from "../lib/format";
import type { Stats } from "../lib/types";
import { useApi } from "../lib/useApi";

export function DashboardPage() {
  const { data, error, loading } = useApi<Stats>("/api/stats");

  if (!data) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="How the toy shop is doing today." />
        {error ? <ErrorNote message={error} /> : <div className="loading">Loading the numbers…</div>}
      </>
    );
  }

  const { totals } = data;

  return (
    <div className={loading ? "refreshing" : ""}>
      <PageHeader title="Dashboard" subtitle="How the toy shop is doing today." />

      <section className="tiles">
        <div className="tile tile-hero">
          <span className="tile-label">Total revenue</span>
          <span className="tile-value hero">{formatCompactPrice(totals.revenueCents)}</span>
          <span className="tile-note">All time, excluding cancelled orders</span>
        </div>
        <div className="tile">
          <span className="tile-label">Orders</span>
          <span className="tile-value">{formatNumber(totals.orders)}</span>
          <span className="tile-note">
            {totals.pendingOrders > 0 ? (
              <Link to="/orders?status=PENDING">{totals.pendingOrders} waiting to be packed →</Link>
            ) : (
              "Nothing waiting"
            )}
          </span>
        </div>
        <div className="tile">
          <span className="tile-label">Average order</span>
          <span className="tile-value">{formatPrice(totals.averageOrderCents)}</span>
          <span className="tile-note">Per non-cancelled order</span>
        </div>
        <div className="tile">
          <span className="tile-label">Customers</span>
          <span className="tile-value">{formatNumber(totals.customers)}</span>
          <span className="tile-note">{formatNumber(totals.products)} active products</span>
        </div>
      </section>

      <section className="grid-2-1">
        <div className="panel">
          <div className="panel-head">
            <h2>Daily revenue</h2>
          </div>
          <RevenueChart data={data.salesByDay} />
        </div>
        <div className="panel">
          <div className="panel-head">
            <h2>Orders by status</h2>
            <Link to="/orders" className="panel-link">
              All orders →
            </Link>
          </div>
          <StatusBars data={data.ordersByStatus} />
        </div>
      </section>

      <section className="grid-2-1">
        <div className="panel">
          <div className="panel-head">
            <h2>Recent orders</h2>
            <Link to="/orders" className="panel-link">
              View all →
            </Link>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th className="num">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link to={`/orders/${o.id}`} className="strong-link">
                        #{o.orderNumber}
                      </Link>
                      <div className="muted small">{formatDate(o.createdAt)}</div>
                    </td>
                    <td>
                      {o.user.name}
                      <div className="muted small">{o.user.email}</div>
                    </td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="num strong">{formatPrice(o.totalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="stack">
          <div className="panel">
            <div className="panel-head">
              <h2>Best sellers</h2>
            </div>
            <ol className="rank-list">
              {data.topProducts.map(({ product, unitsSold }, i) => (
                <li key={product.id}>
                  <span className="rank">{i + 1}</span>
                  <Thumb emoji={product.emoji} color={product.color} image={product.images[0]} size={38} />
                  <Link to={`/products/${product.id}`} className="rank-name">
                    {product.name}
                  </Link>
                  <span className="rank-value">{unitsSold} sold</span>
                </li>
              ))}
              {data.topProducts.length === 0 && <li className="muted">No sales yet.</li>}
            </ol>
          </div>
          <div className="panel">
            <div className="panel-head">
              <h2>Low stock</h2>
              <Link to="/products?sort=stock" className="panel-link">
                Manage →
              </Link>
            </div>
            <ul className="rank-list">
              {data.lowStock.map((p) => (
                <li key={p.id}>
                  <Thumb emoji={p.emoji} color={p.color} image={p.images[0]} size={38} />
                  <Link to={`/products/${p.id}`} className="rank-name">
                    {p.name}
                  </Link>
                  <span className={`stock-pill${p.stock === 0 ? " out" : ""}`}>
                    <span aria-hidden>{p.stock === 0 ? "⛔" : "⚠️"}</span> {p.stock === 0 ? "Sold out" : `${p.stock} left`}
                  </span>
                </li>
              ))}
              {data.lowStock.length === 0 && <li className="muted">Everything is well stocked. 🎉</li>}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
