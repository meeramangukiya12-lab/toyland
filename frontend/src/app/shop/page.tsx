import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/Pagination";
import { ProductGrid } from "@/components/ProductGrid";
import { ShopFilters, SortSelect } from "@/components/ShopControls";
import { AGE_GROUPS } from "@/lib/config";
import { fetchApi } from "@/lib/server-api";
import type { Category, Paginated, Product } from "@/lib/types";

export const metadata: Metadata = { title: "Shop all toys" };

const ALLOWED = ["q", "category", "age", "minPrice", "maxPrice", "inStock", "onSale", "featured", "sort", "page"] as const;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const params: Record<string, string> = {};
  for (const key of ALLOWED) {
    const value = raw[key];
    const single = Array.isArray(value) ? value[0] : value;
    if (single) params[key] = single;
  }

  const query = new URLSearchParams({ ...params, limit: "12" });
  const [productsRes, categoriesRes] = await Promise.all([
    fetchApi<Paginated<Product>>(`/api/products?${query.toString()}`),
    fetchApi<{ items: Category[] }>("/api/categories"),
  ]);

  const categories = categoriesRes.data?.items ?? [];
  const category = categories.find((c) => c.slug === params.category);
  const age = AGE_GROUPS.find((a) => a.value === params.age);
  const result = productsRes.data;

  const title = params.q
    ? `Results for “${params.q}”`
    : category
      ? category.name
      : params.onSale
        ? "Deals & discounts"
        : params.featured
          ? "Featured toys"
          : age
            ? `Toys for ${age.name.toLowerCase()} (${age.label})`
            : "All toys";

  const subtitle = category?.description ?? "Find the perfect toy for every age, interest and imagination.";
  const { sort: _sort, page: _page, ...filterParams } = params;
  const filterKey = JSON.stringify(filterParams);

  return (
    <div className="container">
      <section className="page-banner" style={{ background: category?.color }}>
        <div>
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link> <span>/</span> <Link href="/shop">Shop</Link>
            {category && (
              <>
                <span>/</span> <span>{category.name}</span>
              </>
            )}
          </nav>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <span className="page-banner-emoji" aria-hidden>
          {category?.emoji ?? (params.onSale ? "🔥" : age?.emoji ?? "🎠")}
        </span>
      </section>

      <div className="shop-layout">
        <ShopFilters key={filterKey} params={params} categories={categories} />

        <div className="shop-results">
          <div className="results-bar">
            <p>
              {result ? (
                <>
                  <strong>{result.total}</strong> toy{result.total === 1 ? "" : "s"} found
                </>
              ) : (
                "Loading toys…"
              )}
            </p>
            <SortSelect params={params} />
          </div>

          {!result ? (
            <div className="empty-state">
              <span className="empty-emoji">🔌</span>
              <h2>We can&apos;t reach the toy box</h2>
              <p>The ToyLand server seems to be offline. Please try again in a moment.</p>
            </div>
          ) : result.items.length === 0 ? (
            <div className="empty-state">
              <span className="empty-emoji">🔍</span>
              <h2>No toys match those filters</h2>
              <p>Try removing a filter or searching for something else.</p>
              <Link href="/shop" className="btn btn-primary">
                Show all toys
              </Link>
            </div>
          ) : (
            <>
              <ProductGrid products={result.items} columns={3} />
              <Pagination page={result.page} totalPages={result.totalPages} basePath="/shop" params={params} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
