// Minimal shapes of the Cloudflare bindings the Workers use (kept local so no runtime types package is needed).
export type D1Result<T = Record<string, unknown>> = { results: T[]; meta?: { changes?: number; last_row_id?: number } };
export type D1Stmt = {
  bind(...v: unknown[]): D1Stmt;
  run(): Promise<D1Result>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
};
export type D1 = { prepare(q: string): D1Stmt; batch(s: D1Stmt[]): Promise<D1Result[]> };

export type R2Object = { body: ReadableStream; httpEtag: string; size: number; httpMetadata?: { contentType?: string } };
export type R2 = {
  get(key: string): Promise<R2Object | null>;
  put(key: string, value: ArrayBuffer | ReadableStream | string, opts?: { httpMetadata?: { contentType?: string; cacheControl?: string } }): Promise<unknown>;
  delete(keys: string | string[]): Promise<void>;
};

export interface SiteEnv { DB?: D1; MEDIA?: R2 }

/** Reads a built file (dist/) as the host stores it: Static Assets in production, KV on the preview host. */
export type AssetReader = (path: string) => Promise<string | null>;
