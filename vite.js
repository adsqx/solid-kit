// For pages with Tailwind 4 or other @layer styles. Styles outside a layer always win over the ones inside, so a utility on a
// block (`class="rounded-none"`) would do nothing. This puts the kit's styles in a layer of their own:
//   plugins: [solidKitLayer(), …]   and in the page's CSS:   @layer theme, base, kit, components, utilities;
/** @param {string} [name] */
export function solidKitLayer(name = "kit") {
  const folder = new URL("./src/", import.meta.url).pathname;
  return {
    name: "solid-kit-layer", enforce: /** @type {const} */ ("pre"),
    /** @param {string} code @param {string} id */
    transform(code, id) {
      const file = id.split("?")[0].replaceAll("\\", "/");
      if (!file.endsWith(".css") || !file.includes(folder.replace(/^\/([A-Za-z]:)/, "$1")) && !file.includes("/@adsq/solid-kit/src/")) return;
      return { code: `@layer ${name} {\n${code}\n}`, map: null };
    },
  };
}
