import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import { fileURLToPath as path } from "node:url";
const here = (s) => path(new URL(s, import.meta.url));
export default defineConfig({
  root: here("./baseline"),
  base: "./",
  plugins: [solid()],
  resolve: {
    dedupe: ["solid-js", "@adsq/solid-signal-store"],
    alias: {
      "@adsq/solid-kit/tokens.css": here("../../src/tokens.css"),
      "@adsq/solid-kit": here("../../src/index.tsx"),
    },
  },
  build: { outDir: here("./dist/baseline"), emptyOutDir: true },
});
