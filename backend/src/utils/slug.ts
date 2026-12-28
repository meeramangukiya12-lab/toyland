export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

/**
 * Builds a slug from `input` and appends -2, -3, ... until `isTaken` returns false.
 */
export async function uniqueSlug(input: string, isTaken: (slug: string) => Promise<boolean>): Promise<string> {
  const base = slugify(input) || "item";
  let candidate = base;
  let suffix = 2;
  while (await isTaken(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}
