import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCartPanel } from "@/components/AddToCartPanel";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductGrid } from "@/components/ProductGrid";
import { ReviewSection } from "@/components/ReviewSection";
import { Stars } from "@/components/Stars";
import { FREE_SHIPPING_CENTS } from "@/lib/config";
import { ageLabel, discountPercent, formatPrice } from "@/lib/format";
import { fetchApi } from "@/lib/server-api";
import type { Product, ProductDetail } from "@/lib/types";

type Params = Promise<{ slug: string }>;
type DetailResponse = { product: ProductDetail; related: Product[] };

async function load(slug: string) {
  return fetchApi<DetailResponse>(`/api/products/${encodeURIComponent(slug)}`);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await load(slug);
  if (!data) return { title: "Toy not found" };
  return { title: data.product.name, description: data.product.description.slice(0, 160) };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const { data, status } = await load(slug);

  if (status === 404) notFound();
  if (!data) {
    return (
      <div className="container">
        <div className="empty-state">
          <span className="empty-emoji">🔌</span>
          <h2>We can&apos;t reach the toy box</h2>
          <p>The ToyLand server seems to be offline. Please try again in a moment.</p>
        </div>
      </div>
    );
  }

  const { product, related } = data;
  const discount = discountPercent(product.priceCents, product.compareAtCents);
  const { reviews, ...productForCart } = product;

  return (
    <div className="container">
      <nav className="breadcrumbs crumbs-page" aria-label="Breadcrumb">
        <Link href="/">Home</Link> <span>/</span> <Link href="/shop">Shop</Link> <span>/</span>
        <Link href={`/shop?category=${product.category.slug}`}>{product.category.name}</Link> <span>/</span>
        <span>{product.name}</span>
      </nav>

      <section className="product-detail">
        <ProductGallery name={product.name} emoji={product.emoji} color={product.color} images={product.images} />

        <div className="product-info">
          <Link href={`/shop?category=${product.category.slug}`} className="category-pill" style={{ background: product.category.color }}>
            {product.category.emoji} {product.category.name}
          </Link>
          <h1>{product.name}</h1>
          <a href="#reviews" className="rating-link">
            <Stars rating={product.rating} size={18} />
            <span>
              {product.rating.toFixed(1)} · {product.reviewCount} review{product.reviewCount === 1 ? "" : "s"}
            </span>
          </a>

          <div className="detail-price">
            <span className="price-now">{formatPrice(product.priceCents)}</span>
            {discount > 0 && (
              <>
                <span className="price-was">{formatPrice(product.compareAtCents!)}</span>
                <span className="badge badge-pink">Save {discount}%</span>
              </>
            )}
          </div>

          <p className="detail-description">{product.description}</p>

          <ul className="spec-chips">
            <li>
              <span>🎂</span> Ages {ageLabel(product.ageGroup)}
            </li>
            {product.brand && (
              <li>
                <span>🏷️</span> {product.brand}
              </li>
            )}
            <li>
              <span>🛡️</span> Safety tested
            </li>
          </ul>

          <AddToCartPanel product={productForCart} />

          <div className="delivery-cards">
            <div>
              <span>🚚</span>
              <p>
                <strong>Free delivery</strong> on orders over {formatPrice(FREE_SHIPPING_CENTS)}
              </p>
            </div>
            <div>
              <span>🎁</span>
              <p>
                <strong>Free gift wrap</strong> available at checkout
              </p>
            </div>
            <div>
              <span>↩️</span>
              <p>
                <strong>30-day returns</strong>, no fuss
              </p>
            </div>
          </div>
        </div>
      </section>

      <ReviewSection
        productId={product.id}
        productSlug={product.slug}
        rating={product.rating}
        reviewCount={product.reviewCount}
        reviews={reviews}
      />

      {related.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">💡 You might also love</span>
              <h2>More from {product.category.name}</h2>
            </div>
          </div>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
