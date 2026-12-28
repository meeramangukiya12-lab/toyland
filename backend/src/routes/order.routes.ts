import { Router } from "express";
import crypto from "node:crypto";
import { z } from "zod";
import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { config } from "../config";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { ORDER_STATUSES, PAYMENT_METHODS } from "../constants";
import { HttpError } from "../utils/http-error";
import { cleanQuery, param } from "../utils/query";

const router = Router();

const required = (label: string, min = 2, max = 120) =>
  z.string().trim().min(min, `Please enter your ${label}.`).max(max, `${label} is too long.`);

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1, "Quantity must be at least 1.").max(20, "You can order up to 20 of each toy."),
      }),
    )
    .min(1, "Your cart is empty.")
    .max(50),
  shipping: z.object({
    name: required("full name"),
    phone: required("phone number", 6, 20),
    line1: required("street address", 3),
    line2: z.string().trim().max(120).optional(),
    city: required("city"),
    state: required("state / province"),
    postalCode: required("postal code", 3, 12),
    country: required("country"),
  }),
  paymentMethod: z.enum(PAYMENT_METHODS),
  notes: z.string().trim().max(500).optional(),
});

const adminListSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

const statusSchema = z.object({ status: z.enum(ORDER_STATUSES) });

const orderInclude = {
  items: true,
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.OrderInclude;

function newOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-6);
  const random = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `TL-${stamp}${random}`;
}

async function restoreStock(tx: Prisma.TransactionClient, orderId: string) {
  const items = await tx.orderItem.findMany({ where: { orderId, productId: { not: null } } });
  for (const item of items) {
    await tx.product.update({ where: { id: item.productId! }, data: { stock: { increment: item.quantity } } });
  }
}

// POST /api/orders — place an order from cart items. Prices are always taken from the database.
router.post("/", requireAuth, async (req, res) => {
  const data = createOrderSchema.parse(req.body);

  const quantities = new Map<string, number>();
  for (const item of data.items) quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);

  const order = await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({ where: { id: { in: [...quantities.keys()] } } });
    const byId = new Map(products.map((p) => [p.id, p]));

    const lines: Prisma.OrderItemCreateWithoutOrderInput[] = [];
    let subtotalCents = 0;

    for (const [productId, quantity] of quantities) {
      const product = byId.get(productId);
      if (!product || !product.isActive) {
        throw new HttpError(400, "One of the toys in your cart is no longer available. Please review your cart.");
      }
      const updated = await tx.product.updateMany({
        where: { id: productId, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (updated.count === 0) {
        throw new HttpError(
          409,
          product.stock > 0
            ? `Only ${product.stock} left of "${product.name}". Please lower the quantity.`
            : `"${product.name}" just sold out. Please remove it from your cart.`,
        );
      }
      subtotalCents += product.priceCents * quantity;
      lines.push({
        product: { connect: { id: product.id } },
        name: product.name,
        emoji: product.emoji,
        color: product.color,
        image: product.images[0] ?? null,
        priceCents: product.priceCents,
        quantity,
      });
    }

    const shippingCents = subtotalCents >= config.freeShippingThresholdCents ? 0 : config.flatShippingCents;
    const { shipping } = data;

    return tx.order.create({
      data: {
        orderNumber: newOrderNumber(),
        user: { connect: { id: req.user!.id } },
        paymentMethod: data.paymentMethod,
        notes: data.notes || null,
        subtotalCents,
        shippingCents,
        totalCents: subtotalCents + shippingCents,
        shippingName: shipping.name,
        shippingPhone: shipping.phone,
        shippingLine1: shipping.line1,
        shippingLine2: shipping.line2 || null,
        shippingCity: shipping.city,
        shippingState: shipping.state,
        shippingPostalCode: shipping.postalCode,
        shippingCountry: shipping.country,
        items: { create: lines },
      },
      include: orderInclude,
    });
  });

  res.status(201).json({ order });
});

// GET /api/orders/mine — the signed-in customer's orders
router.get("/mine", requireAuth, async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });
  res.json({ items: orders });
});

// GET /api/orders — all orders (admin)
router.get("/", requireAdmin, async (req, res) => {
  const query = adminListSchema.parse(cleanQuery(req));
  const where: Prisma.OrderWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.q) {
    where.OR = [
      { orderNumber: { contains: query.q, mode: "insensitive" } },
      { shippingName: { contains: query.q, mode: "insensitive" } },
      { user: { email: { contains: query.q, mode: "insensitive" } } },
      { user: { name: { contains: query.q, mode: "insensitive" } } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: { user: { select: { id: true, name: true, email: true } }, _count: { select: { items: true } } },
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);
  res.json({ items, total, page: query.page, limit: query.limit, totalPages: Math.max(1, Math.ceil(total / query.limit)) });
});

// GET /api/orders/:id — order owner or admin
router.get("/:id", requireAuth, async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: param(req, "id") }, include: orderInclude });
  if (!order || (order.userId !== req.user!.id && req.user!.role !== "ADMIN")) {
    throw new HttpError(404, "Order not found.");
  }
  res.json({ order });
});

// POST /api/orders/:id/cancel — customers can cancel orders that haven't been processed yet
router.post("/:id/cancel", requireAuth, async (req, res) => {
  const id = param(req, "id");
  const order = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { id } });
    if (!existing || (existing.userId !== req.user!.id && req.user!.role !== "ADMIN")) {
      throw new HttpError(404, "Order not found.");
    }
    if (existing.status !== "PENDING") {
      throw new HttpError(409, "Only pending orders can be cancelled. Please contact us for help.");
    }
    await restoreStock(tx, id);
    return tx.order.update({ where: { id }, data: { status: "CANCELLED" }, include: orderInclude });
  });
  res.json({ order });
});

// PATCH /api/orders/:id/status — admin status updates (cancelling restocks the items)
router.patch("/:id/status", requireAdmin, async (req, res) => {
  const id = param(req, "id");
  const { status } = statusSchema.parse(req.body);

  const order = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, "Order not found.");
    if (existing.status === status) return tx.order.findUniqueOrThrow({ where: { id }, include: orderInclude });
    if (existing.status === "CANCELLED") {
      throw new HttpError(409, "Cancelled orders can't be reopened. Ask the customer to place a new order.");
    }
    if (status === "CANCELLED") await restoreStock(tx, id);
    return tx.order.update({ where: { id }, data: { status: status as OrderStatus }, include: orderInclude });
  });

  res.json({ order });
});

export default router;
