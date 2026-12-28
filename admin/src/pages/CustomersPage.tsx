import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { EmptyRow, ErrorNote, PageHeader, Pagination } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, errorMessage, toQuery } from "../lib/api";
import { formatDate, formatPrice } from "../lib/format";
import type { Customer, Paginated, Role } from "../lib/types";
import { useApi, useDebounced } from "../lib/useApi";

export function CustomersPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const q = useDebounced(search.trim());
  const role = params.get("role") ?? "";
  const page = Number(params.get("page") ?? 1);

  const { data, error, loading, reload } = useApi<Paginated<Customer>>(`/api/users${toQuery({ q, role, page, limit: 15 })}`);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  }

  async function changeRole(customer: Customer, nextRole: Role) {
    try {
      await api(`/api/users/${customer.id}/role`, { method: "PATCH", body: { role: nextRole } });
      notify(`${customer.name} is now ${nextRole === "ADMIN" ? "an admin" : "a customer"}`);
      reload();
    } catch (err) {
      notify(errorMessage(err), "error");
    }
  }

  return (
    <>
      <PageHeader title="Customers" subtitle={data ? `${data.total} people` : "Everyone with a ToyLand account"} />

      <div className="filters-row">
        <input
          className="input search-input"
          type="search"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            update("page", "");
          }}
        />
        <select className="input" value={role} onChange={(e) => update("role", e.target.value)} aria-label="Role">
          <option value="">All roles</option>
          <option value="CUSTOMER">Customers</option>
          <option value="ADMIN">Admins</option>
        </select>
      </div>

      <ErrorNote message={error} />

      <div className={`panel no-pad${loading ? " refreshing" : ""}`}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Joined</th>
                <th className="num">Orders</th>
                <th className="num">Total spent</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="product-cell">
                      <span className="avatar">{c.name.charAt(0).toUpperCase()}</span>
                      <div>
                        <strong>{c.name}</strong>
                        <div className="muted small">{c.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{formatDate(c.createdAt)}</td>
                  <td className="num">{c.orderCount}</td>
                  <td className="num strong">{formatPrice(c.totalSpentCents)}</td>
                  <td>
                    {c.id === user?.id ? (
                      <span className="role-pill admin">Admin (you)</span>
                    ) : (
                      <select
                        className="input input-sm"
                        value={c.role}
                        onChange={(e) => changeRole(c, e.target.value as Role)}
                        aria-label={`Role for ${c.name}`}
                      >
                        <option value="CUSTOMER">Customer</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    )}
                  </td>
                </tr>
              ))}
              {data && data.items.length === 0 && <EmptyRow colSpan={5}>No people found.</EmptyRow>}
              {!data && !error && <EmptyRow colSpan={5}>Loading…</EmptyRow>}
            </tbody>
          </table>
        </div>
        {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update("page", String(p))} />}
      </div>
    </>
  );
}
