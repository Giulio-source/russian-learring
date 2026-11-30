import { defineConfig } from "vitest/config";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  // Relative URLs: the site lives under /russian-learring/ on GitHub Pages
  // (files in public/ — manifest, icons, sw.js — are referenced as "/x" in index.html).
  base: "./",
  plugins: [viteSingleFile()],
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
