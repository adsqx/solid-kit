import { fileURLToPath } from "node:url";

// For pages with Tailwind 4 or other @layer styles. Styles outside a layer always win over the ones inside, so a utility on a
// block (`class="rounded-none"`) would do nothing. This puts the kit's styles in a layer of their own:
//   plugins: [solidKitLayer(), …]   and in the page's CSS:   @layer theme, base, kit, components, utilities;
/** @param {string} [name] */
export function solidKitLayer(name = "kit") {
  return kitStyles("solid-kit-layer", code => `@layer ${name} {\n${code}\n}`);
}

/** Preserve the DOM and behavior in a site that owns all its component styles. */
export function solidKitUnstyled() {
  return kitStyles("solid-kit-unstyled", () => "");
}

/** @param {string} name @param {(code: string) => string} style */
function kitStyles(name, style) {
  const folder = fileURLToPath(new URL("./src/", import.meta.url)).replaceAll("\\", "/");
  return {
    name, enforce: /** @type {const} */ ("pre"),
    /** @param {string} code @param {string} id */
    transform(code, id) {
      const file = id.split("?")[0].replaceAll("\\", "/");
      if (!file.endsWith(".css") || !file.startsWith(folder) && !file.includes("/@adsq/solid-kit/src/")) return;
      return { code: style(code), map: null };
    },
  };
}
