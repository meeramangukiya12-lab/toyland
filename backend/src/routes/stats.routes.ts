import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAdmin } from "../middleware/auth";
import { ORDER_STATUSES } from "../constants";

const router = Router();
router.use(requireAdmin);

const DAYS = 14;

function dayKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// GET /api/stats — dashboard numbers for the admin panel
router.get("/", async (_req, res) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (DAYS - 1));

  const notCancelled = { status: { not: "CANCELLED" as const } };

  const [revenue, orderCount, customerCount, productCount, byStatus, recentOrders, lowStock, topItems, rangeOrders] =
    await Promise.all([
      prisma.order.aggregate({ where: notCancelled, _sum: { totalCents: true } }),
      prisma.order.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { user: { select: { id: true, name: true, email: true } }, _count: { select: { items: true } } },
      }),
      prisma.product.findMany({
        where: { isActive: true, stock: { lte: 5 } },
        orderBy: { stock: "asc" },
        take: 6,
        select: { id: true, name: true, slug: true, stock: true, emoji: true, color: true, images: true },
      }),
      prisma.orderItem.groupBy({
        by: ["productId"],
        where: { productId: { not: null }, order: notCancelled },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
      prisma.order.findMany({
        where: { ...notCancelled, createdAt: { gte: start } },
        select: { createdAt: true, totalCents: true },
      }),
    ]);

  const topProductRecords = await prisma.product.findMany({
    where: { id: { in: topItems.map((t) => t.productId!) } },
    select: { id: true, name: true, slug: true, emoji: true, color: true, images: true, priceCents: true },
  });
  const productById = new Map(topProductRecords.map((p) => [p.id, p]));

  const days = new Map<string, { date: string; revenueCents: number; orders: number }>();
  for (let i = 0; i < DAYS; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.set(dayKey(d), { date: dayKey(d), revenueCents: 0, orders: 0 });
  }
  for (const order of rangeOrders) {
    const bucket = days.get(dayKey(order.createdAt));
    if (bucket) {
      bucket.revenueCents += order.totalCents;
      bucket.orders += 1;
    }
  }

  const statusCounts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<string, number>;
  for (const row of byStatus) statusCounts[row.status] = row._count._all;

  const validOrders = orderCount - (statusCounts.CANCELLED ?? 0);
  const revenueCents = revenue._sum.totalCents ?? 0;

  res.json({
    totals: {
      revenueCents,
      orders: orderCount,
      customers: customerCount,
      products: productCount,
      averageOrderCents: validOrders > 0 ? Math.round(revenueCents / validOrders) : 0,
      pendingOrders: statusCounts.PENDING ?? 0,
    },
    salesByDay: [...days.values()],
    ordersByStatus: ORDER_STATUSES.map((status) => ({ status, count: statusCounts[status] ?? 0 })),
    topProducts: topItems
      .map((t) => ({ product: productById.get(t.productId!), unitsSold: t._sum.quantity ?? 0 }))
      .filter((t) => t.product),
    lowStock,
    recentOrders,
  });
});

export default router;
