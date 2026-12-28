export type Role = "CUSTOMER" | "ADMIN";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  emoji: string;
  color: string;
}

export interface Category extends CategorySummary {
  description: string;
  sortOrder: number;
  productCount: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  compareAtCents: number | null;
  stock: number;
  images: string[];
  emoji: string;
  color: string;
  ageGroup: string;
  brand: string;
  featured: boolean;
  isActive: boolean;
  rating: number;
  reviewCount: number;
  categoryId: string;
  category: CategorySummary;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: { id: string; name: string };
}

export interface ProductDetail extends Product {
  reviews: Review[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type OrderStatus = "PENDING" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type PaymentMethod = "CASH_ON_DELIVERY" | "CARD_ON_DELIVERY";

export interface OrderItem {
  id: string;
  productId: string | null;
  name: string;
  emoji: string;
  color: string;
  image: string | null;
  priceCents: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  shippingName: string;
  shippingPhone: string;
  shippingLine1: string;
  shippingLine2: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface ReviewHighlight {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  author: string;
  product: { name: string; slug: string; emoji: string; color: string };
}
