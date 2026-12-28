import type { Request } from "express";

/** Returns the query string as a plain object without empty values, ready for zod parsing. */
export function cleanQuery(req: Request): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(req.query).filter(([, value]) => value !== undefined && value !== ""),
  );
}

/** Reads a route parameter as a string (Express types allow string | string[]). */
export function param(req: Request, name: string): string {
  const value = req.params[name];
  return Array.isArray(value) ? value[0] : String(value);
}
