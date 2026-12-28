import type { OrderStatus, PaymentMethod } from "./types";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatPrice = (cents: number) => currency.format(cents / 100);

/** $1,284 under 10K, $12.9K above - for stat tiles and axis ticks. */
export const formatCompactPrice = (cents: number) =>
  cents / 100 >= 10_000 ? compactCurrency.format(cents / 100) : currency.format(Math.round(cents / 100)).replace(/\.00$/, "");

export const formatNumber = (n: number) => n.toLocaleString("en-US");

export function formatDate(iso: string, withTime = false) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const ORDER_STATUSES = Object.keys(STATUS_LABELS) as OrderStatus[];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH_ON_DELIVERY: "Cash on delivery",
  CARD_ON_DELIVERY: "Card on delivery",
};

export const AGE_GROUPS = [
  { value: "0-2", label: "0–2 years" },
  { value: "3-5", label: "3–5 years" },
  { value: "6-8", label: "6–8 years" },
  { value: "9-12", label: "9–12 years" },
  { value: "13+", label: "13+ years" },
];

/** Converts a dollar string from a form field into integer cents. */
export function toCents(value: string): number {
  return Math.round(Number.parseFloat(value || "0") * 100);
}

export const centsToInput = (cents: number | null | undefined) => (cents == null ? "" : (cents / 100).toFixed(2));
