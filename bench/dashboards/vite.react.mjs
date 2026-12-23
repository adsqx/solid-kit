import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath as path } from "node:url";
const here = (s) => path(new URL(s, import.meta.url));
export default defineConfig({
  root: here("./react"),
  base: "./",
  esbuild: { jsx: "automatic" },
  plugins: [tailwind()],
  resolve: {
    alias: {
      cn: here("./react/cn.ts"),
      "@/registry/new-york-v4/ui": here("./react/ui"),
    },
  },
  build: { outDir: here("./dist/react"), emptyOutDir: true },
});
