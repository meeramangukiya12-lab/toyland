import { AGE_GROUPS, API_URL } from "./config";
import type { OrderStatus, PaymentMethod } from "./types";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatPrice(cents: number): string {
  return currency.format(cents / 100);
}

export function discountPercent(priceCents: number, compareAtCents: number | null): number {
  if (!compareAtCents || compareAtCents <= priceCents) return 0;
  return Math.round(((compareAtCents - priceCents) / compareAtCents) * 100);
}

/** Uploaded images are stored as /uploads/... paths on the API server. */
export function assetUrl(path: string): string {
  return /^https?:\/\//.test(path) ? path : `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

export function formatDate(iso: string, withTime = false): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

export function ageLabel(value: string): string {
  return AGE_GROUPS.find((a) => a.value === value)?.label ?? value;
}

export const STATUS_META: Record<OrderStatus, { label: string; emoji: string; tone: string }> = {
  PENDING: { label: "Order placed", emoji: "📝", tone: "yellow" },
  PROCESSING: { label: "Packing", emoji: "🎁", tone: "blue" },
  SHIPPED: { label: "On the way", emoji: "🚚", tone: "purple" },
  DELIVERED: { label: "Delivered", emoji: "🏠", tone: "mint" },
  CANCELLED: { label: "Cancelled", emoji: "✖️", tone: "gray" },
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH_ON_DELIVERY: "Cash on delivery",
  CARD_ON_DELIVERY: "Card on delivery",
};

export function pluralize(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}
