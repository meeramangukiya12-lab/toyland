import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { signToken } from "../lib/jwt";
import { requireAuth } from "../middleware/auth";
import { HttpError } from "../utils/http-error";

const router = Router();

const publicUser = { id: true, name: true, email: true, role: true, createdAt: true } as const;

const email = z.string().trim().toLowerCase().email("Please enter a valid email address.");

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(60, "Name is too long."),
  email,
  password: z.string().min(6, "Password must be at least 6 characters.").max(100, "Password is too long."),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1, "Please enter your password."),
});

const updateMeSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(60).optional(),
    currentPassword: z.string().optional(),
    newPassword: z.string().min(6, "New password must be at least 6 characters.").max(100).optional(),
  })
  .refine((data) => !data.newPassword || data.currentPassword, {
    message: "Enter your current password to set a new one.",
    path: ["currentPassword"],
  });

router.post("/register", async (req, res) => {
  const data = registerSchema.parse(req.body);
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new HttpError(409, "An account with this email already exists.");

  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, password: await bcrypt.hash(data.password, 10) },
    select: publicUser,
  });
  res.status(201).json({ token: signToken({ sub: user.id, role: user.role }), user });
});

router.post("/login", async (req, res) => {
  const data = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user || !(await bcrypt.compare(data.password, user.password))) {
    throw new HttpError(401, "Invalid email or password.");
  }
  const { password: _password, updatedAt: _updatedAt, ...safeUser } = user;
  res.json({ token: signToken({ sub: user.id, role: user.role }), user: safeUser });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: publicUser });
  res.json({ user });
});

router.put("/me", requireAuth, async (req, res) => {
  const data = updateMeSchema.parse(req.body);
  const update: { name?: string; password?: string } = {};
  if (data.name) update.name = data.name;

  if (data.newPassword) {
    const current = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    if (!(await bcrypt.compare(data.currentPassword ?? "", current.password))) {
      throw new HttpError(400, "Your current password is incorrect.");
    }
    update.password = await bcrypt.hash(data.newPassword, 10);
  }

  const user = await prisma.user.update({ where: { id: req.user!.id }, data: update, select: publicUser });
  res.json({ user });
});

export default router;
