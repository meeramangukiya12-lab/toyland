import Link from "next/link";

interface PaginationProps {
  page: number;
  totalPages: number;
  basePath: string;
  params: Record<string, string>;
}

function pageList(page: number, total: number): (number | "…")[] {
  const pages = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "…")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push("…");
    result.push(p);
  });
  return result;
}

export function Pagination({ page, totalPages, basePath, params }: PaginationProps) {
  if (totalPages <= 1) return null;

  const href = (p: number) => {
    const search = new URLSearchParams(params);
    if (p > 1) search.set("page", String(p));
    else search.delete("page");
    const qs = search.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <nav className="pagination" aria-label="Pages">
      {page > 1 ? (
        <Link href={href(page - 1)} className="page-btn">
          ← Prev
        </Link>
      ) : (
        <span className="page-btn disabled">← Prev</span>
      )}
      {pageList(page, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="page-gap">
            …
          </span>
        ) : (
          <Link key={p} href={href(p)} className={`page-btn${p === page ? " active" : ""}`} aria-current={p === page ? "page" : undefined}>
            {p}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link href={href(page + 1)} className="page-btn">
          Next →
        </Link>
      ) : (
        <span className="page-btn disabled">Next →</span>
      )}
    </nav>
  );
}
