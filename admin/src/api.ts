// Thin client for the admin API (worker/admin.ts). Same origin, cookie session, and a header that marks requests as
// coming from this app (the Worker refuses changes without it).
export class ApiError extends Error {
  constructor(public status: number, public code: string, public detail?: unknown) { super(code); }
}

let onUnauthenticated: (() => void) | null = null;
export const setUnauthenticatedHandler = (fn: () => void) => { onUnauthenticated = fn; };

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("X-PCCP-Admin", "1");
  let body = init.body;
  if (init.json !== undefined) { headers.set("Content-Type", "application/json"); body = JSON.stringify(init.json); }
  const res = await fetch(`/api/admin/${path}`, { ...init, body, headers, credentials: "same-origin" });
  if (res.status === 401 && path !== "login" && onUnauthenticated) onUnauthenticated();
  const type = res.headers.get("Content-Type") || "";
  const data = type.includes("application/json") ? await res.json().catch(() => ({})) : await res.text();
  if (!res.ok) {
    const d = data as { error?: string; detail?: unknown };
    throw new ApiError(res.status, d?.error || `http${res.status}`, d?.detail);
  }
  return data as T;
}

export type User = { username: string; displayName: string | null; mustChangePassword: boolean; lastLoginAt: string | null; passwordChangedAt: string | null };
