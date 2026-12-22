// Types of the edge renderer bundle (dist-worker/entry-server.js, built from src/entry-server.tsx).
declare module "*/dist-worker/entry-server.js" {
  import type { NewsOverlay, SiteContent } from "../src/content/runtime";
  export type RenderResult =
    | { kind: "page"; status: number; html: string; head: string; htmlAttributes: string }
    | { kind: "redirect"; status: number; location: string };
  export function render(url: string, content: SiteContent, news: NewsOverlay): Promise<RenderResult>;
  export function loaderData(url: string, content: SiteContent, news: NewsOverlay): Promise<Record<string, unknown> | null>;
  export function paths(news: NewsOverlay): { path: string; lastmod?: string }[];
  export const articleShellSlug: string | null;
  export const builtInSlugs: string[];
}
