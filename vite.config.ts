import { defineConfig } from "vite";

export default defineConfig({
  build: {
    // Never inline assets as base64 — keeps a strict CSP (no data: needed)
    // and keeps images cacheable/compressible as separate files.
    assetsInlineLimit: 0,
    sourcemap: true,
  },
});
