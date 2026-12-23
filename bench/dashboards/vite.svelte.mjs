import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { fileURLToPath } from "node:url";
const here = (name) => fileURLToPath(new URL(name, import.meta.url));
export default defineConfig({
  root: here("./svelte"),
  base: "./",
  plugins: [svelte()],
  build: { outDir: here("./dist/svelte"), emptyOutDir: true }
});
