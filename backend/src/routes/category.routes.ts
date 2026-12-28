import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAdmin } from "../middleware/auth";
import { HttpError } from "../utils/http-error";
import { param } from "../utils/query";
import { uniqueSlug } from "../utils/slug";

const router = Router();

const categorySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(60),
  description: z.string().trim().max(300).optional(),
  emoji: z.string().trim().min(1).max(16).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex value like #FFD6E0.").optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
});

const withCounts = {
  _count: { select: { products: { where: { isActive: true } } } },
} as const;

router.get("/", async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: withCounts,
  });
  res.json({ items: categories.map(({ _count, ...c }) => ({ ...c, productCount: _count.products })) });
});

router.get("/:slug", async (req, res) => {
  const category = await prisma.category.findUnique({ where: { slug: param(req, "slug") }, include: withCounts });
  if (!category) throw new HttpError(404, "Category not found.");
  const { _count, ...rest } = category;
  res.json({ category: { ...rest, productCount: _count.products } });
});

router.post("/", requireAdmin, async (req, res) => {
  const data = categorySchema.parse(req.body);
  const slug = await uniqueSlug(data.name, async (s) => !!(await prisma.category.findUnique({ where: { slug: s } })));
  const category = await prisma.category.create({ data: { ...data, slug } });
  res.status(201).json({ category });
});

router.put("/:id", requireAdmin, async (req, res) => {
  const id = param(req, "id");
  const data = categorySchema.partial().parse(req.body);
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Category not found.");

  let slug = existing.slug;
  if (data.name && data.name !== existing.name) {
    slug = await uniqueSlug(data.name, async (s) => {
      const found = await prisma.category.findUnique({ where: { slug: s } });
      return !!found && found.id !== id;
    });
  }
  const category = await prisma.category.update({ where: { id }, data: { ...data, slug } });
  res.json({ category });
});

router.delete("/:id", requireAdmin, async (req, res) => {
  const id = param(req, "id");
  const productCount = await prisma.product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    throw new HttpError(
      409,
      `This category still has ${productCount} product${productCount === 1 ? "" : "s"}. Move or delete them first.`,
    );
  }
  await prisma.category.delete({ where: { id } });
  res.status(204).end();
});

export default router;
