import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { requireAdmin } from "../middleware/auth";
import { HttpError } from "../utils/http-error";
import { cleanQuery, param } from "../utils/query";

const router = Router();
router.use(requireAdmin);

const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(["CUSTOMER", "ADMIN"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

// GET /api/users — customers and admins with order totals (admin)
router.get("/", async (req, res) => {
  const query = listSchema.parse(cleanQuery(req));
  const where: Prisma.UserWhereInput = {};
  if (query.role) where.role = query.role;
  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { email: { contains: query.q, mode: "insensitive" } },
    ];
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: { id: true, name: true, email: true, role: true, createdAt: true, _count: { select: { orders: true } } },
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  const spend = await prisma.order.groupBy({
    by: ["userId"],
    where: { userId: { in: users.map((u) => u.id) }, status: { not: "CANCELLED" } },
    _sum: { totalCents: true },
  });
  const spendByUser = new Map(spend.map((s) => [s.userId, s._sum.totalCents ?? 0]));

  res.json({
    items: users.map(({ _count, ...u }) => ({ ...u, orderCount: _count.orders, totalSpentCents: spendByUser.get(u.id) ?? 0 })),
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  });
});

// PATCH /api/users/:id/role — promote or demote (admin)
router.patch("/:id/role", async (req, res) => {
  const id = param(req, "id");
  const { role } = z.object({ role: z.enum(["CUSTOMER", "ADMIN"]) }).parse(req.body);
  if (id === req.user!.id) throw new HttpError(400, "You can't change your own role.");
  const user = await prisma.user.update({
    where: { id },
    data: { role },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  res.json({ user });
});

export default router;
