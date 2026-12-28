"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ProductArt } from "@/components/ProductArt";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/auth";
import { useToast } from "@/context/toast";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatPrice, pluralize } from "@/lib/format";
import type { Order, User } from "@/lib/types";

export default function AccountPage() {
  const router = useRouter();
  const { user, ready, logout, setUser } = useAuth();
  const toast = useToast();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (ready && !user) router.replace("/login?next=/account");
  }, [ready, user, router]);

  const userId = user?.id;
  const userName = user?.name;

  useEffect(() => {
    if (userName) setName(userName);
  }, [userName]);

  useEffect(() => {
    if (!userId) return;
    api<{ items: Order[] }>("/api/orders/mine")
      .then((res) => setOrders(res.items))
      .catch((error) => {
        toast.show(errorMessage(error), "error");
        setOrders([]);
      });
  }, [userId, toast]);

  if (!ready || !user) {
    return (
      <div className="container">
        <div className="page-loading">
          <span className="loader-emoji">🧸</span>
        </div>
      </div>
    );
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await api<{ user: User }>("/api/auth/me", {
        method: "PUT",
        body: { name, ...(newPassword ? { currentPassword, newPassword } : {}) },
      });
      setUser(res.user);
      setCurrentPassword("");
      setNewPassword("");
      toast.show("Your profile was saved", "success", "✨");
    } catch (error) {
      toast.show(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  function signOut() {
    logout();
    toast.show("You've been signed out. See you soon!", "info", "👋");
    router.push("/");
  }

  return (
    <div className="container">
      <div className="account-hero">
        <span className="account-avatar">{user.name.charAt(0).toUpperCase()}</span>
        <div>
          <h1>Hi, {user.name.split(" ")[0]}! 👋</h1>
          <p className="muted">
            {user.email} · Member since {formatDate(user.createdAt)}
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={signOut}>
          Sign out
        </button>
      </div>

      <div className="account-layout">
        <section className="card">
          <div className="card-head">
            <h2>📦 My orders</h2>
            {orders && <span className="muted">{pluralize(orders.length, "order")}</span>}
          </div>
          {!orders ? (
            <div className="skeleton-list">
              <div className="skeleton" />
              <div className="skeleton" />
            </div>
          ) : orders.length === 0 ? (
            <div className="empty-mini">
              <span aria-hidden>🎁</span>
              <p>No orders yet. Your first toy adventure is waiting!</p>
              <Link href="/shop" className="btn btn-primary btn-sm">
                Start shopping
              </Link>
            </div>
          ) : (
            <ul className="order-list">
              {orders.map((order) => (
                <li key={order.id}>
                  <Link href={`/orders/${order.id}`} className="order-row">
                    <div className="order-thumbs">
                      {order.items.slice(0, 3).map((item) => (
                        <ProductArt key={item.id} emoji={item.emoji} color={item.color} image={item.image} size="sm" />
                      ))}
                    </div>
                    <div className="order-row-info">
                      <strong>#{order.orderNumber}</strong>
                      <span className="muted small">
                        {formatDate(order.createdAt)} · {pluralize(order.items.reduce((s, i) => s + i.quantity, 0), "item")}
                      </span>
                    </div>
                    <StatusBadge status={order.status} />
                    <strong className="order-row-total">{formatPrice(order.totalCents)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>⚙️ Profile</h2>
          </div>
          <form className="stack" onSubmit={saveProfile}>
            <label className="field">
              <span>Name</span>
              <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="field">
              <span>Email</span>
              <input value={user.email} disabled />
            </label>
            <hr />
            <p className="muted small">Change password (optional)</p>
            <label className="field">
              <span>Current password</span>
              <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
            </label>
            <label className="field">
              <span>New password</span>
              <input type="password" minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
            </label>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
