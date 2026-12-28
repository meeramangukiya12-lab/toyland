import Link from "next/link";
import type { Category } from "@/lib/types";
import { Logo } from "./Logo";

export function Footer({ categories }: { categories: Category[] }) {
  return (
    <footer className="site-footer">
      <svg className="footer-wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden>
        <path d="M0 50 C 180 90 360 10 540 40 S 900 90 1080 45 S 1320 10 1440 40 V90 H0 Z" />
      </svg>
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo light />
          <p>
            Thoughtfully chosen toys that spark imagination, laughter and learning, delivered with a sprinkle of joy to
            your door.
          </p>
          <div className="footer-badges">
            <span>🛡️ Safety tested</span>
            <span>🌱 Eco packaging</span>
            <span>🚚 Fast delivery</span>
          </div>
        </div>
        <div>
          <h4>Shop</h4>
          <ul>
            <li>
              <Link href="/shop">All toys</Link>
            </li>
            {categories.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link href={`/shop?category=${c.slug}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Your account</h4>
          <ul>
            <li>
              <Link href="/account">My orders</Link>
            </li>
            <li>
              <Link href="/wishlist">Wishlist</Link>
            </li>
            <li>
              <Link href="/cart">Cart</Link>
            </li>
            <li>
              <Link href="/login">Sign in</Link>
            </li>
            <li>
              <Link href="/register">Create account</Link>
            </li>
          </ul>
        </div>
        <div>
          <h4>The ToyLand promise</h4>
          <ul className="footer-promise">
            <li>🎁 Free shipping over $50</li>
            <li>↩️ 30-day happy returns</li>
            <li>💝 Free gift wrapping</li>
            <li>💬 Friendly help, 7 days a week</li>
          </ul>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} ToyLand. Made with 💖 for curious kids everywhere.</span>
      </div>
    </footer>
  );
}
