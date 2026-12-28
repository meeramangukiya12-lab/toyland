import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import { NewsletterForm } from "@/components/NewsletterForm";
import { ProductGrid } from "@/components/ProductGrid";
import { Stars } from "@/components/Stars";
import { AGE_GROUPS } from "@/lib/config";
import { fetchApi } from "@/lib/server-api";
import type { Category, Paginated, Product, ReviewHighlight } from "@/lib/types";

export const dynamic = "force-dynamic";

const HERO_TOYS = [
  { emoji: "🧸", className: "hero-toy main" },
  { emoji: "🚀", className: "hero-toy t1" },
  { emoji: "🦄", className: "hero-toy t2" },
  { emoji: "🧩", className: "hero-toy t3" },
  { emoji: "🎨", className: "hero-toy t4" },
  { emoji: "🚂", className: "hero-toy t5" },
];

const PERKS = [
  { emoji: "🛡️", title: "Safety first", text: "Every toy is tested to strict child-safety standards.", color: "var(--mint-l)" },
  { emoji: "🚚", title: "Speedy delivery", text: "Free shipping over $50, dispatched within 24 hours.", color: "var(--blue-l)" },
  { emoji: "🎁", title: "Free gift wrap", text: "Add a bow and a handwritten note at no extra cost.", color: "var(--pink-l)" },
  { emoji: "↩️", title: "Happy returns", text: "Not a perfect fit? Return it within 30 days.", color: "var(--yellow-l)" },
];

function SectionHead({ eyebrow, title, href, linkLabel }: { eyebrow: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="section-head">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {href && (
        <Link href={href} className="see-all">
          {linkLabel ?? "See all"} <ArrowRightIcon size={18} />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [categories, featured, fresh, deals, highlights] = await Promise.all([
    fetchApi<{ items: Category[] }>("/api/categories"),
    fetchApi<Paginated<Product>>("/api/products?featured=true&limit=8&sort=popular"),
    fetchApi<Paginated<Product>>("/api/products?sort=newest&limit=4"),
    fetchApi<Paginated<Product>>("/api/products?onSale=true&inStock=true&limit=4&sort=price-desc"),
    fetchApi<{ items: ReviewHighlight[] }>("/api/reviews/highlights"),
  ]);

  const offline = categories.status === 0;

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow eyebrow-white">🎉 The holiday toy shop is open!</span>
            <h1>
              Where every day is{" "}
              <span className="squiggle">
                playday
                <svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden>
                  <path d="M4 16 C 40 4, 70 22, 110 12 S 180 4, 220 14 S 280 20, 296 8" />
                </svg>
              </span>
              !
            </h1>
            <p className="hero-lead">
              Discover cuddly friends, brain-building puzzles, zoomy racers and creative kits, handpicked to spark
              giggles, curiosity and big imaginations.
            </p>
            <div className="hero-actions">
              <Link href="/shop" className="btn btn-primary btn-lg">
                Shop all toys <ArrowRightIcon size={20} />
              </Link>
              <Link href="/shop?onSale=true" className="btn btn-outline btn-lg">
                🔥 Today&apos;s deals
              </Link>
            </div>
            <ul className="hero-trust">
              {fresh.data && fresh.data.total > 0 && (
                <li>
                  <strong>{fresh.data.total}</strong> joyful toys
                </li>
              )}
              <li>
                <strong>24h</strong> dispatch
              </li>
              <li>
                <strong>30-day</strong> happy returns
              </li>
            </ul>
          </div>
          <div className="hero-visual" aria-hidden>
            <div className="hero-blob" />
            <div className="hero-ring" />
            {HERO_TOYS.map((toy) => (
              <span key={toy.emoji} className={toy.className}>
                {toy.emoji}
              </span>
            ))}
            <span className="confetti c1" />
            <span className="confetti c2" />
            <span className="confetti c3" />
            <span className="confetti c4" />
          </div>
        </div>
        <svg className="hero-wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden>
          <path d="M0 40 C 240 80 480 0 720 40 S 1200 80 1440 30 V80 H0 Z" />
        </svg>
      </section>

      {offline && (
        <div className="container">
          <div className="alert alert-warn">
            🔌 The toy shop server isn&apos;t reachable right now. Start the backend (<code>npm run dev</code> in{" "}
            <code>backend</code>) and refresh.
          </div>
        </div>
      )}

      {categories.data && categories.data.items.length > 0 && (
        <section className="section container">
          <SectionHead eyebrow="🧭 Explore" title="Shop by category" href="/shop" linkLabel="Browse everything" />
          <div className="category-grid">
            {categories.data.items.map((c) => (
              <Link key={c.id} href={`/shop?category=${c.slug}`} className="category-tile" style={{ background: c.color }}>
                <span className="category-emoji">{c.emoji}</span>
                <strong>{c.name}</strong>
                <span className="category-count">{c.productCount} toys</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {featured.data && featured.data.items.length > 0 && (
        <section className="section container">
          <SectionHead eyebrow="⭐ Staff picks" title="Featured toys" href="/shop?featured=true" />
          <ProductGrid products={featured.data.items} />
        </section>
      )}

      <section className="section container promo-grid">
        <div className="promo promo-purple">
          <div>
            <span className="eyebrow eyebrow-white">Limited time</span>
            <h3>Holiday Toy Fest</h3>
            <p>Big savings on building sets, RC racers, dollhouses and more. While stocks last!</p>
            <Link href="/shop?onSale=true" className="btn btn-secondary">
              Grab the deals <ArrowRightIcon size={18} />
            </Link>
          </div>
          <span className="promo-emoji" aria-hidden>
            🎁
          </span>
        </div>
        <div className="promo promo-yellow">
          <div>
            <span className="eyebrow">For tiny hands</span>
            <h3>Baby&apos;s first toys</h3>
            <p>Soft, safe and sensory-friendly picks for little explorers aged 0–2.</p>
            <Link href="/shop?age=0-2" className="btn btn-primary">
              Shop baby toys <ArrowRightIcon size={18} />
            </Link>
          </div>
          <span className="promo-emoji" aria-hidden>
            🍼
          </span>
        </div>
      </section>

      <section className="section container">
        <SectionHead eyebrow="🎂 Just right" title="Shop by age" />
        <div className="age-grid">
          {AGE_GROUPS.map((a) => (
            <Link key={a.value} href={`/shop?age=${encodeURIComponent(a.value)}`} className="age-tile">
              <span className="age-bubble" style={{ background: a.color }}>
                {a.emoji}
              </span>
              <strong>{a.name}</strong>
              <span className="muted">{a.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {deals.data && deals.data.items.length > 0 && (
        <section className="section container">
          <SectionHead eyebrow="🔥 Hot deals" title="Big smiles, small prices" href="/shop?onSale=true" />
          <ProductGrid products={deals.data.items} />
        </section>
      )}

      {fresh.data && fresh.data.items.length > 0 && (
        <section className="section container">
          <SectionHead eyebrow="🆕 Fresh in" title="New arrivals" href="/shop?sort=newest" />
          <ProductGrid products={fresh.data.items} />
        </section>
      )}

      <section className="section container">
        <div className="perks">
          {PERKS.map((perk) => (
            <div key={perk.title} className="perk">
              <span className="perk-icon" style={{ background: perk.color }}>
                {perk.emoji}
              </span>
              <div>
                <strong>{perk.title}</strong>
                <p>{perk.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {highlights.data && highlights.data.items.length > 0 && (
        <section className="section container">
          <SectionHead eyebrow="💬 Happy families" title="What parents are saying" />
          <div className="testimonials">
            {highlights.data.items.slice(0, 3).map((r) => (
              <figure key={r.id} className="testimonial">
                <Stars rating={r.rating} size={18} />
                <blockquote>&ldquo;{r.comment}&rdquo;</blockquote>
                <figcaption>
                  <span className="testimonial-toy" style={{ background: r.product.color }}>
                    {r.product.emoji}
                  </span>
                  <span>
                    <strong>{r.author}</strong>
                    <Link href={`/product/${r.product.slug}`}>on {r.product.name}</Link>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="section container">
        <div className="newsletter">
          <span className="newsletter-float f1" aria-hidden>
            🎈
          </span>
          <span className="newsletter-float f2" aria-hidden>
            ⭐
          </span>
          <span className="newsletter-float f3" aria-hidden>
            🪀
          </span>
          <div className="newsletter-copy">
            <h2>Join the ToyLand Club</h2>
            <p>Be first to hear about new toys, birthday surprises and members-only deals. No spam, just fun.</p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
