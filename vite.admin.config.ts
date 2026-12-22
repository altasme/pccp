// Builds the admin app (admin/) into dist/admin/, served at /admin by the Worker (worker/serve.ts).
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  root: "admin",
  base: "/admin/",
  publicDir: false,
  plugins: [react(), tailwindcss()],
  build: { outDir: "../dist/admin", emptyOutDir: true, target: "es2022", sourcemap: false, chunkSizeWarningLimit: 900 },
  server: { port: 5174 },
});
