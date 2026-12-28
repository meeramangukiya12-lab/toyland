import { SERVER_API_URL } from "./config";

export interface FetchResult<T> {
  data: T | null;
  /** HTTP status, or 0 when the API could not be reached at all. */
  status: number;
}

/** Fetches JSON from the API on the server. Never throws, so pages can render friendly fallbacks. */
export async function fetchApi<T>(path: string): Promise<FetchResult<T>> {
  try {
    const res = await fetch(`${SERVER_API_URL}${path}`, { cache: "no-store" });
    if (!res.ok) return { data: null, status: res.status };
    return { data: (await res.json()) as T, status: res.status };
  } catch {
    return { data: null, status: 0 };
  }
}
