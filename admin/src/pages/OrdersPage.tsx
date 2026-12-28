import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { EmptyRow, ErrorNote, PageHeader, Pagination, StatusBadge } from "../components/ui";
import { toQuery } from "../lib/api";
import { ORDER_STATUSES, PAYMENT_LABELS, STATUS_LABELS, formatDate, formatPrice } from "../lib/format";
import type { OrderSummary, Paginated } from "../lib/types";
import { useApi, useDebounced } from "../lib/useApi";

export function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const q = useDebounced(search.trim());
  const status = params.get("status") ?? "";
  const page = Number(params.get("page") ?? 1);

  const { data, error, loading } = useApi<Paginated<OrderSummary>>(`/api/orders${toQuery({ q, status, page, limit: 15 })}`);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  }

  return (
    <>
      <PageHeader title="Orders" subtitle={data ? `${data.total} orders` : "Every order placed in the store"} />

      <div className="filters-row">
        <input
          className="input search-input"
          type="search"
          placeholder="Search order number, customer name or email…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            update("page", "");
          }}
        />
        <div className="segmented" role="tablist" aria-label="Filter by status">
          <button type="button" className={!status ? "active" : ""} onClick={() => update("status", "")}>
            All
          </button>
          {ORDER_STATUSES.map((s) => (
            <button key={s} type="button" className={status === s ? "active" : ""} onClick={() => update("status", s)}>
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </div>

      <ErrorNote message={error} />

      <div className={`panel no-pad${loading ? " refreshing" : ""}`}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Payment</th>
                <th>Status</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link to={`/orders/${o.id}`} className="strong-link">
                      #{o.orderNumber}
                    </Link>
                  </td>
                  <td>{formatDate(o.createdAt, true)}</td>
                  <td>
                    {o.user.name}
                    <div className="muted small">{o.user.email}</div>
                  </td>
                  <td>{o._count.items}</td>
                  <td className="small">{PAYMENT_LABELS[o.paymentMethod]}</td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="num strong">{formatPrice(o.totalCents)}</td>
                </tr>
              ))}
              {data && data.items.length === 0 && <EmptyRow colSpan={7}>No orders found.</EmptyRow>}
              {!data && !error && <EmptyRow colSpan={7}>Loading orders…</EmptyRow>}
            </tbody>
          </table>
        </div>
        {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update("page", String(p))} />}
      </div>
    </>
  );
}
