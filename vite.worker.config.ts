// Builds src/entry-server.tsx into one ES module for the Worker (dist-worker/entry-server.js, not public).
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  publicDir: false,
  resolve: { conditions: ["worker", "browser", "import", "module", "default"] },
  ssr: { noExternal: true, target: "webworker", resolve: { conditions: ["worker", "browser", "import", "module", "default"], externalConditions: ["worker", "browser"] } },
  build: {
    ssr: "src/entry-server.tsx",
    outDir: "dist-worker",
    emptyOutDir: true,
    target: "es2022",
    minify: true,
    rollupOptions: { output: { format: "es", entryFileNames: "entry-server.js", inlineDynamicImports: true } },
  },
});
