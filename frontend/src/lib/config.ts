export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
export const SERVER_API_URL = process.env.API_URL ?? API_URL;
export const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL ?? "http://localhost:5174";

export const STORE_NAME = "ToyLand";
export const FREE_SHIPPING_CENTS = 5000;
export const FLAT_SHIPPING_CENTS = 499;
export const MAX_PER_ITEM = 20;

export const AGE_GROUPS = [
  { value: "0-2", label: "0–2 yrs", name: "Baby", emoji: "👶", color: "#FFD6E0" },
  { value: "3-5", label: "3–5 yrs", name: "Preschool", emoji: "🎈", color: "#FFE8B3" },
  { value: "6-8", label: "6–8 yrs", name: "Big Kids", emoji: "🚲", color: "#C9E9FF" },
  { value: "9-12", label: "9–12 yrs", name: "Tweens", emoji: "🛹", color: "#D4F5E9" },
  { value: "13+", label: "13+ yrs", name: "Teens", emoji: "🎧", color: "#E8DCFF" },
] as const;

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "popular", label: "Most popular" },
  { value: "rating", label: "Top rated" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
] as const;
