// The Tailwind 3 theme that SolidUI 0.x asks for: its colour names, radii and the animations of the recipes.
const colour = name => `hsl(var(--${name}))`, pair = name => ({ DEFAULT: colour(name), foreground: colour(name + "-foreground") });
const height = "var(--kb-accordion-content-height)";
export const theme = {
  darkMode: ["variant", [".dark &", '[data-kb-theme="dark"] &']],
  theme: { extend: {
    colors: {
      ...Object.fromEntries(["border", "input", "ring", "background", "foreground"].map(name => [name, colour(name)])),
      ...Object.fromEntries(["primary", "secondary", "destructive", "info", "success", "warning", "error", "muted", "accent", "popover", "card"].map(name => [name, pair(name)])),
    },
    borderRadius: { xl: "calc(var(--radius) + 4px)", lg: "var(--radius)", md: "calc(var(--radius) - 2px)", sm: "calc(var(--radius) - 4px)" },
    keyframes: {
      "accordion-down": { from: { height: 0 }, to: { height } }, "accordion-up": { from: { height }, to: { height: 0 } },
      "content-show": { from: { opacity: 0, transform: "scale(0.96)" }, to: { opacity: 1, transform: "scale(1)" } },
      "content-hide": { from: { opacity: 1, transform: "scale(1)" }, to: { opacity: 0, transform: "scale(0.96)" } },
    },
    animation: { "accordion-down": "accordion-down 0.2s ease-out", "accordion-up": "accordion-up 0.2s ease-out", "content-show": "content-show 0.2s ease-out", "content-hide": "content-hide 0.2s ease-out" },
  } },
};
