import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import { fileURLToPath as path } from "node:url";
const here = (s) => path(new URL(s, import.meta.url));
export default defineConfig(({ mode }) => ({
  root: here("./solid"),
  base: "./",
  plugins: [solid()],
  resolve: {
    dedupe: ["solid-js", "@adsq/solid-signal-store"],
    alias: {
      "rank-table": here(mode === "reference" ? "./solid/reference.jsx" : "../../src/index.tsx"),
      "@adsq/solid-kit/tokens.css": here("../../src/tokens.css"),
      "@adsq/solid-kit": here("../../src/index.tsx"),
    },
  },
  build: { outDir: here(mode === "reference" ? "./dist/solid-for" : "./dist/solid"), emptyOutDir: true },
}));
