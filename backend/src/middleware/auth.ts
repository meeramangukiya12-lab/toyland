import type { NextFunction, Request, Response } from "express";
import type { Role } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { verifyToken } from "../lib/jwt";
import { HttpError } from "../utils/http-error";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function readToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  return header.slice("Bearer ".length).trim() || null;
}

async function resolveUser(token: string): Promise<AuthUser | null> {
  try {
    const payload = verifyToken(token);
    return await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true },
    });
  } catch {
    return null;
  }
}

/** Requires a valid login token; attaches the user to req.user. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = readToken(req);
  if (!token) throw new HttpError(401, "Please sign in to continue.");
  const user = await resolveUser(token);
  if (!user) throw new HttpError(401, "Your session has expired. Please sign in again.");
  req.user = user;
  next();
}

/** Requires a logged-in admin. */
export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  await requireAuth(req, res, () => undefined);
  if (req.user?.role !== "ADMIN") throw new HttpError(403, "Admin access only.");
  next();
}

/** Attaches the user if a valid token is present, but never rejects the request. */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = readToken(req);
  if (token) {
    const user = await resolveUser(token);
    if (user) req.user = user;
  }
  next();
}
