import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ConfirmDialog, EmptyRow, ErrorNote, PageHeader, Pagination, Thumb } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { STORE_URL, api, errorMessage, toQuery } from "../lib/api";
import { formatPrice } from "../lib/format";
import type { Category, Paginated, Product } from "../lib/types";
import { useApi, useDebounced } from "../lib/useApi";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name A–Z" },
  { value: "stock", label: "Lowest stock" },
  { value: "price-asc", label: "Price ↑" },
  { value: "price-desc", label: "Price ↓" },
  { value: "popular", label: "Best selling" },
];

export function ProductsPage() {
  const { notify } = useToast();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const q = useDebounced(search.trim());
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);

  const page = Number(params.get("page") ?? 1);
  const category = params.get("category") ?? "";
  const status = params.get("status") ?? "all";
  const sort = params.get("sort") ?? "newest";

  const { data, error, loading, reload } = useApi<Paginated<Product>>(
    `/api/products${toQuery({ q, category, status, sort, page, limit: 12 })}`,
  );
  const { data: categories } = useApi<{ items: Category[] }>("/api/categories");

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  }

  async function toggle(product: Product, field: "isActive" | "featured") {
    try {
      await api(`/api/products/${product.id}`, { method: "PUT", body: { [field]: !product[field] } });
      notify(`${product.name} updated`);
      reload();
    } catch (err) {
      notify(errorMessage(err), "error");
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/api/products/${deleting.id}`, { method: "DELETE" });
      notify(`${deleting.name} deleted`);
      setDeleting(null);
      reload();
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={data ? `${data.total} toys in the catalogue` : "Your toy catalogue"}
        actions={
          <Link to="/products/new" className="btn btn-primary">
            + Add product
          </Link>
        }
      />

      <div className="filters-row">
        <input
          className="input search-input"
          type="search"
          placeholder="Search by name, brand or description…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            update("page", "");
          }}
        />
        <select className="input" value={category} onChange={(e) => update("category", e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {categories?.items.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.emoji} {c.name}
            </option>
          ))}
        </select>
        <select className="input" value={status} onChange={(e) => update("status", e.target.value)} aria-label="Status">
          <option value="all">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Hidden</option>
        </select>
        <select className="input" value={sort} onChange={(e) => update("sort", e.target.value)} aria-label="Sort">
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              Sort: {s.label}
            </option>
          ))}
        </select>
      </div>

      <ErrorNote message={error} />

      <div className={`panel no-pad${loading ? " refreshing" : ""}`}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th className="num">Price</th>
                <th className="num">Stock</th>
                <th>Visible</th>
                <th>Featured</th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((p) => (
                <tr key={p.id} className={p.isActive ? "" : "row-muted"}>
                  <td>
                    <div className="product-cell">
                      <Thumb emoji={p.emoji} color={p.color} image={p.images[0]} />
                      <div>
                        <Link to={`/products/${p.id}`} className="strong-link">
                          {p.name}
                        </Link>
                        <div className="muted small">
                          {p.brand || "No brand"} · ★ {p.rating.toFixed(1)} ({p.reviewCount})
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    {p.category.emoji} {p.category.name}
                  </td>
                  <td className="num">
                    <strong>{formatPrice(p.priceCents)}</strong>
                    {p.compareAtCents && <div className="muted small strike">{formatPrice(p.compareAtCents)}</div>}
                  </td>
                  <td className="num">
                    <span className={`stock-pill${p.stock === 0 ? " out" : p.stock <= 5 ? " low" : ""}`}>
                      {p.stock === 0 ? "Sold out" : p.stock}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`switch${p.isActive ? " on" : ""}`}
                      onClick={() => toggle(p, "isActive")}
                      aria-pressed={p.isActive}
                      aria-label={p.isActive ? "Hide from store" : "Show in store"}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`switch${p.featured ? " on" : ""}`}
                      onClick={() => toggle(p, "featured")}
                      aria-pressed={p.featured}
                      aria-label={p.featured ? "Remove from featured" : "Feature on home page"}
                    />
                  </td>
                  <td className="actions-col">
                    <a href={`${STORE_URL}/product/${p.slug}`} target="_blank" rel="noreferrer" className="icon-btn" title="View in store">
                      👁️
                    </a>
                    <Link to={`/products/${p.id}`} className="icon-btn" title="Edit">
                      ✏️
                    </Link>
                    <button type="button" className="icon-btn danger" title="Delete" onClick={() => setDeleting(p)}>
                      🗑️
                    </button>
                  </td>
                </tr>
              ))}
              {data && data.items.length === 0 && <EmptyRow colSpan={7}>No products match these filters.</EmptyRow>}
              {!data && !error && <EmptyRow colSpan={7}>Loading products…</EmptyRow>}
            </tbody>
          </table>
        </div>
        {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update("page", String(p))} />}
      </div>

      {deleting && (
        <ConfirmDialog
          title="Delete product?"
          message={
            <>
              <strong>{deleting.name}</strong> will be removed from the store. Past orders keep their copy of the item.
              To hide it temporarily instead, switch off &ldquo;Visible&rdquo;.
            </>
          }
          busy={busy}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
