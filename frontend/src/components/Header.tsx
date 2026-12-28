"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/context/auth";
import { useCart } from "@/context/cart";
import { useWishlist } from "@/context/wishlist";
import { ADMIN_URL } from "@/lib/config";
import type { Category } from "@/lib/types";
import { CartIcon, HeartIcon, SearchIcon, UserIcon } from "./Icons";
import { Logo } from "./Logo";

export function Header({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, ready: authReady } = useAuth();
  const { count, ready: cartReady } = useCart();
  const { items: wishlist, ready: wishReady } = useWishlist();
  const [query, setQuery] = useState("");

  function onSearch(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  const navLinks = [
    { href: "/shop", label: "All Toys", emoji: "✨" },
    ...categories.slice(0, 6).map((c) => ({ href: `/shop?category=${c.slug}`, label: c.name, emoji: c.emoji })),
    { href: "/shop?onSale=true", label: "Deals", emoji: "🔥" },
  ];

  return (
    <>
      <div className="announcement">
        <div className="container announcement-inner">
          <span>🎁 Free shipping on orders over $50</span>
          <span className="hide-sm">🛡️ Safety-tested toys</span>
          <span className="hide-sm">💝 Free gift wrapping</span>
        </div>
      </div>
      <header className="site-header">
        <div className="container header-main">
          <Logo />

          <form className="search" role="search" onSubmit={onSearch}>
            <SearchIcon size={20} />
            <input
              type="search"
              placeholder="Search teddy bears, building bricks, drones…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search toys"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Search
            </button>
          </form>

          <nav className="header-actions" aria-label="Account">
            {authReady && user?.role === "ADMIN" && (
              <a href={ADMIN_URL} className="header-pill hide-sm" target="_blank" rel="noreferrer">
                🛠️ Admin
              </a>
            )}
            <Link href="/wishlist" className="icon-btn" aria-label="Wishlist">
              <HeartIcon />
              {wishReady && wishlist.length > 0 && <span className="bubble bubble-pink">{wishlist.length}</span>}
            </Link>
            <Link href={user ? "/account" : "/login"} className="icon-btn icon-btn-labeled" aria-label="Account">
              <UserIcon />
              <span className="hide-sm">{authReady ? (user ? `Hi, ${user.name.split(" ")[0]}` : "Sign in") : "…"}</span>
            </Link>
            <Link href="/cart" className="icon-btn icon-btn-cart" aria-label={`Cart with ${count} items`}>
              <CartIcon />
              {cartReady && count > 0 && <span className="bubble">{count}</span>}
            </Link>
          </nav>
        </div>
        <nav className="category-nav" aria-label="Categories">
          <div className="container category-nav-inner">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-chip${pathname === link.href ? " active" : ""}`}
              >
                <span aria-hidden>{link.emoji}</span> {link.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}
