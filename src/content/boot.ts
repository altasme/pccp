// Runs in the browser before the app hydrates. When the Worker rendered a page from content published in the admin
// panel, it embeds the same content as JSON in #pccp-content; applying it here makes the browser render exactly what
// the server rendered. Prerendered pages have no such element and keep the built-in defaults.
import { applyContent, type NewsOverlay, type SiteContent } from "./runtime";

if (typeof document !== "undefined") {
  const el = document.getElementById("pccp-content");
  if (el?.textContent) {
    try {
      const parsed = JSON.parse(el.textContent) as { content: SiteContent; news?: NewsOverlay };
      applyContent(parsed.content, parsed.news);
    } catch {
      // Malformed content falls back to the defaults; the page still works.
    }
  }
}
