import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";

const router = Router();

// GET /api/reviews/highlights — recent happy reviews for the storefront home page
router.get("/reviews/highlights", async (_req, res) => {
  const reviews = await prisma.review.findMany({
    where: { rating: { gte: 4 }, product: { isActive: true } },
    orderBy: { createdAt: "desc" },
    take: 6,
    include: {
      user: { select: { name: true } },
      product: { select: { name: true, slug: true, emoji: true, color: true } },
    },
  });
  res.json({
    items: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      author: r.user.name.split(" ")[0],
      product: r.product,
    })),
  });
});

// POST /api/newsletter — join the mailing list
router.post("/newsletter", async (req, res) => {
  const { email } = z
    .object({ email: z.string().trim().toLowerCase().email("Please enter a valid email address.") })
    .parse(req.body);
  await prisma.subscriber.upsert({ where: { email }, create: { email }, update: {} });
  res.status(201).json({ message: "You're on the list! Watch your inbox for toy news and treats." });
});

export default router;
