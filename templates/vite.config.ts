import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
export default defineConfig({ root: new URL(".", import.meta.url).pathname, base: "./", plugins: [solid()], build: { target: "es2022", outDir: "../dist/templates", emptyOutDir: true } });
