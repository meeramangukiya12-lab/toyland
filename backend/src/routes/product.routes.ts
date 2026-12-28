import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { optionalAuth, requireAdmin, requireAuth } from "../middleware/auth";
import { AGE_GROUPS } from "../constants";
import { HttpError } from "../utils/http-error";
import { cleanQuery, param } from "../utils/query";
import { uniqueSlug } from "../utils/slug";

const router = Router();

const categorySummary = { select: { id: true, name: true, slug: true, emoji: true, color: true } } as const;

const SORTS = ["newest", "price-asc", "price-desc", "rating", "popular", "name", "stock"] as const;
type Sort = (typeof SORTS)[number];

const ORDER_BY: Record<Sort, Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }, { id: "asc" }],
  "price-asc": [{ priceCents: "asc" }, { id: "asc" }],
  "price-desc": [{ priceCents: "desc" }, { id: "asc" }],
  rating: [{ rating: "desc" }, { reviewCount: "desc" }, { id: "asc" }],
  popular: [{ orderItems: { _count: "desc" } }, { rating: "desc" }, { id: "asc" }],
  name: [{ name: "asc" }, { id: "asc" }],
  stock: [{ stock: "asc" }, { name: "asc" }, { id: "asc" }],
};

const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(140).optional(),
  age: z.enum(AGE_GROUPS).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  inStock: z.enum(["true", "false"]).optional(),
  featured: z.enum(["true", "false"]).optional(),
  onSale: z.enum(["true", "false"]).optional(),
  ids: z.string().max(5000).optional(),
  sort: z.enum(SORTS).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  status: z.enum(["active", "inactive", "all"]).default("active"),
});

const productSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may only contain lowercase letters, numbers and dashes.")
    .max(140)
    .optional(),
  description: z.string().trim().min(10, "Description must be at least 10 characters.").max(5000),
  priceCents: z.number().int().min(0).max(10_000_000),
  compareAtCents: z.number().int().min(0).max(10_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(100_000),
  images: z.array(z.string().trim().min(1).max(500)).max(8).optional(),
  emoji: z.string().trim().min(1).max(16).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex value like #FFE4EC.").optional(),
  ageGroup: z.enum(AGE_GROUPS),
  brand: z.string().trim().max(60).optional(),
  featured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  categoryId: z.string().min(1, "Please choose a category."),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1, "Rating must be between 1 and 5.").max(5, "Rating must be between 1 and 5."),
  comment: z.string().trim().min(3, "Please write a few words about the toy.").max(1000),
});

function assertComparePrice(priceCents: number, compareAtCents: number | null | undefined) {
  if (compareAtCents != null && compareAtCents <= priceCents) {
    throw new HttpError(400, "The compare-at (original) price must be higher than the selling price.");
  }
}

async function assertCategory(categoryId: string) {
  const exists = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!exists) throw new HttpError(400, "The selected category does not exist.");
}

async function slugFor(name: string, requested: string | undefined, ignoreId?: string) {
  return uniqueSlug(requested ?? name, async (s) => {
    const found = await prisma.product.findUnique({ where: { slug: s }, select: { id: true } });
    return !!found && found.id !== ignoreId;
  });
}

async function refreshRating(productId: string) {
  const agg = await prisma.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: true });
  await prisma.product.update({
    where: { id: productId },
    data: { rating: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviewCount: agg._count },
  });
}

// GET /api/products — searchable, filterable, paginated catalogue
router.get("/", optionalAuth, async (req, res) => {
  const query = listQuerySchema.parse(cleanQuery(req));
  const isAdmin = req.user?.role === "ADMIN";
  const where: Prisma.ProductWhereInput = {};

  if (!isAdmin || query.status === "active") where.isActive = true;
  else if (query.status === "inactive") where.isActive = false;

  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { description: { contains: query.q, mode: "insensitive" } },
      { brand: { contains: query.q, mode: "insensitive" } },
      { category: { name: { contains: query.q, mode: "insensitive" } } },
    ];
  }
  if (query.category) where.category = { slug: query.category };
  if (query.age) where.ageGroup = query.age;
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.priceCents = {
      ...(query.minPrice !== undefined ? { gte: Math.round(query.minPrice * 100) } : {}),
      ...(query.maxPrice !== undefined ? { lte: Math.round(query.maxPrice * 100) } : {}),
    };
  }
  if (query.inStock === "true") where.stock = { gt: 0 };
  if (query.featured === "true") where.featured = true;
  if (query.onSale === "true") where.compareAtCents = { not: null };
  if (query.ids) where.id = { in: query.ids.split(",").map((id) => id.trim()).filter(Boolean).slice(0, 100) };

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { category: categorySummary },
      orderBy: ORDER_BY[query.sort],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  res.json({
    items,
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  });
});

// GET /api/products/:idOrSlug — product details with reviews and related toys
router.get("/:idOrSlug", optionalAuth, async (req, res) => {
  const key = param(req, "idOrSlug");
  const product = await prisma.product.findFirst({
    where: { OR: [{ id: key }, { slug: key }] },
    include: {
      category: categorySummary,
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { user: { select: { id: true, name: true } } },
      },
    },
  });
  if (!product || (!product.isActive && req.user?.role !== "ADMIN")) {
    throw new HttpError(404, "We couldn't find that toy.");
  }

  const related = await prisma.product.findMany({
    where: { categoryId: product.categoryId, isActive: true, id: { not: product.id } },
    include: { category: categorySummary },
    orderBy: [{ rating: "desc" }, { createdAt: "desc" }],
    take: 4,
  });

  res.json({ product, related });
});

router.post("/", requireAdmin, async (req, res) => {
  const data = productSchema.parse(req.body);
  assertComparePrice(data.priceCents, data.compareAtCents);
  await assertCategory(data.categoryId);
  const slug = await slugFor(data.name, data.slug);
  const product = await prisma.product.create({
    data: { ...data, slug },
    include: { category: categorySummary },
  });
  res.status(201).json({ product });
});

router.put("/:id", requireAdmin, async (req, res) => {
  const id = param(req, "id");
  const data = productSchema.partial().parse(req.body);
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Product not found.");

  assertComparePrice(
    data.priceCents ?? existing.priceCents,
    data.compareAtCents === undefined ? existing.compareAtCents : data.compareAtCents,
  );
  if (data.categoryId) await assertCategory(data.categoryId);
  const slug = data.slug && data.slug !== existing.slug ? await slugFor(existing.name, data.slug, id) : existing.slug;

  const product = await prisma.product.update({
    where: { id },
    data: { ...data, slug },
    include: { category: categorySummary },
  });
  res.json({ product });
});

router.delete("/:id", requireAdmin, async (req, res) => {
  await prisma.product.delete({ where: { id: param(req, "id") } });
  res.status(204).end();
});

// POST /api/products/:id/reviews — create or update the signed-in user's review
router.post("/:id/reviews", requireAuth, async (req, res) => {
  const productId = param(req, "id");
  const data = reviewSchema.parse(req.body);
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true, isActive: true } });
  if (!product || !product.isActive) throw new HttpError(404, "We couldn't find that toy.");

  const review = await prisma.review.upsert({
    where: { userId_productId: { userId: req.user!.id, productId } },
    create: { ...data, userId: req.user!.id, productId },
    update: data,
    include: { user: { select: { id: true, name: true } } },
  });
  await refreshRating(productId);
  res.status(201).json({ review });
});

router.delete("/:id/reviews/:reviewId", requireAuth, async (req, res) => {
  const review = await prisma.review.findUnique({ where: { id: param(req, "reviewId") } });
  if (!review || review.productId !== param(req, "id")) throw new HttpError(404, "Review not found.");
  if (review.userId !== req.user!.id && req.user!.role !== "ADMIN") {
    throw new HttpError(403, "You can only delete your own reviews.");
  }
  await prisma.review.delete({ where: { id: review.id } });
  await refreshRating(review.productId);
  res.status(204).end();
});

export default router;
