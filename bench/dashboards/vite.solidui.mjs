import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import tailwind from "tailwindcss-v3";
import twAnimate from "tailwindcss-animate";
import { fileURLToPath } from "node:url";
const here = (name) => fileURLToPath(new URL(name, import.meta.url));
export default defineConfig({
  root: here("./solidui"),
  base: "./",
  plugins: [solid()],
  resolve: { dedupe: ["solid-js"], alias: { "~": here("./solidui") } },
  css: { postcss: { plugins: [tailwind({
    darkMode: ["class"],
    content: [here("./solidui/**/*.{html,jsx,tsx}")],
    theme: { extend: {
      borderRadius: { sm: "var(--radius)", md: "var(--radius)", lg: "var(--radius)" },
      colors: {
        background: "var(--surface)", border: "var(--stroke)", foreground: "var(--text)",
        card: "var(--surface)", "card-foreground": "var(--text)", input: "var(--stroke)",
        ring: "var(--accent)", accent: "var(--accent)", "accent-foreground": "var(--page)",
        primary: "var(--accent)", "primary-foreground": "var(--page)",
        secondary: "var(--surface)", "secondary-foreground": "var(--text)",
        muted: "var(--surface)", "muted-foreground": "var(--soft)", destructive: "#b22526",
        "error-foreground": "#b22526"
      }
    }},
    plugins: [twAnimate],
  })] } },
  build: { outDir: here("./dist/solidui"), emptyOutDir: true }
});
