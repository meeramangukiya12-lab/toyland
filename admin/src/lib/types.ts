export type Role = "CUSTOMER" | "ADMIN";
export type OrderStatus = "PENDING" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type PaymentMethod = "CASH_ON_DELIVERY" | "CARD_ON_DELIVERY";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface Customer extends User {
  orderCount: number;
  totalSpentCents: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  emoji: string;
  color: string;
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
  category: { id: string; name: string; slug: string; emoji: string; color: string };
  createdAt: string;
  updatedAt: string;
}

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

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  totalCents: number;
  shippingName: string;
  createdAt: string;
  user: { id: string; name: string; email: string };
  _count: { items: number };
}

export interface Order extends Omit<OrderSummary, "_count"> {
  subtotalCents: number;
  shippingCents: number;
  shippingPhone: string;
  shippingLine1: string;
  shippingLine2: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  notes: string | null;
  updatedAt: string;
  items: OrderItem[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Stats {
  totals: {
    revenueCents: number;
    orders: number;
    customers: number;
    products: number;
    averageOrderCents: number;
    pendingOrders: number;
  };
  salesByDay: { date: string; revenueCents: number; orders: number }[];
  ordersByStatus: { status: OrderStatus; count: number }[];
  topProducts: {
    unitsSold: number;
    product: { id: string; name: string; slug: string; emoji: string; color: string; images: string[]; priceCents: number };
  }[];
  lowStock: { id: string; name: string; slug: string; stock: number; emoji: string; color: string; images: string[] }[];
  recentOrders: OrderSummary[];
}
