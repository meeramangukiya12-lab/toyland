"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AGE_GROUPS, SORT_OPTIONS } from "@/lib/config";
import type { Category } from "@/lib/types";
import { FilterIcon } from "./Icons";

type Params = Record<string, string>;

function buildUrl(params: Params, changes: Record<string, string | null>) {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
  }
  next.delete("page");
  const qs = next.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

export function ShopFilters({ params, categories }: { params: Params; categories: Category[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [minPrice, setMinPrice] = useState(params.minPrice ?? "");
  const [maxPrice, setMaxPrice] = useState(params.maxPrice ?? "");

  const go = (changes: Record<string, string | null>) => router.push(buildUrl(params, changes), { scroll: false });

  function applyPrice(event: FormEvent) {
    event.preventDefault();
    go({ minPrice: minPrice || null, maxPrice: maxPrice || null });
  }

  const activeCount = ["category", "age", "minPrice", "maxPrice", "inStock", "onSale", "q"].filter((k) => params[k]).length;

  return (
    <aside className={`filters${open ? " open" : ""}`}>
      <button type="button" className="filters-toggle btn btn-outline" onClick={() => setOpen((o) => !o)}>
        <FilterIcon size={18} /> Filters {activeCount > 0 && <span className="bubble bubble-inline">{activeCount}</span>}
      </button>

      <div className="filters-panel">
        <div className="filters-head">
          <h3>Filters</h3>
          {activeCount > 0 && (
            <button type="button" className="link-btn" onClick={() => router.push("/shop")}>
              Clear all
            </button>
          )}
        </div>

        <section className="filter-group">
          <h4>Category</h4>
          <div className="filter-list">
            <button
              type="button"
              className={`filter-option${!params.category ? " active" : ""}`}
              onClick={() => go({ category: null })}
            >
              <span className="filter-emoji">✨</span> All toys
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`filter-option${params.category === c.slug ? " active" : ""}`}
                onClick={() => go({ category: params.category === c.slug ? null : c.slug })}
              >
                <span className="filter-emoji" style={{ background: c.color }}>
                  {c.emoji}
                </span>
                <span className="filter-label">{c.name}</span>
                <span className="filter-count">{c.productCount}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="filter-group">
          <h4>Age</h4>
          <div className="chip-row">
            {AGE_GROUPS.map((a) => (
              <button
                key={a.value}
                type="button"
                className={`chip${params.age === a.value ? " active" : ""}`}
                onClick={() => go({ age: params.age === a.value ? null : a.value })}
              >
                {a.emoji} {a.label}
              </button>
            ))}
          </div>
        </section>

        <section className="filter-group">
          <h4>Price</h4>
          <form className="price-filter" onSubmit={applyPrice}>
            <label>
              <span className="sr-only">Minimum price</span>
              <input type="number" min={0} placeholder="$ Min" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
            </label>
            <span aria-hidden>–</span>
            <label>
              <span className="sr-only">Maximum price</span>
              <input type="number" min={0} placeholder="$ Max" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
            </label>
            <button type="submit" className="btn btn-secondary btn-sm">
              Go
            </button>
          </form>
        </section>

        <section className="filter-group">
          <h4>Availability</h4>
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={params.inStock === "true"}
              onChange={(e) => go({ inStock: e.target.checked ? "true" : null })}
            />
            <span className="toggle" aria-hidden />
            In stock only
          </label>
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={params.onSale === "true"}
              onChange={(e) => go({ onSale: e.target.checked ? "true" : null })}
            />
            <span className="toggle" aria-hidden />
            On sale 🔥
          </label>
        </section>
      </div>
    </aside>
  );
}

export function SortSelect({ params }: { params: Params }) {
  const router = useRouter();
  return (
    <label className="sort-select">
      <span>Sort by</span>
      <select
        value={params.sort ?? "newest"}
        onChange={(e) => router.push(buildUrl(params, { sort: e.target.value === "newest" ? null : e.target.value }), { scroll: false })}
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
