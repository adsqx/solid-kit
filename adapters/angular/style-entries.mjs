// Writes adapters/angular/styles/<part>.css: the sheets one part needs, for an app that does not want all of styles.css.
import { mkdir, writeFile } from "node:fs/promises";
import { styleGraph } from "../styles-graph.mjs";

const kebab = name => name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
export async function styleEntries() {
  const entries = new Map();
  for (const [module, sheets] of await styleGraph()) if (sheets.length) entries.set(kebab(module) + ".css",
    "/* Made by style-entries.mjs. */\n" + sheets.map(sheet => `@import '../../../src/${sheet}';\n`).join("") + "@import '../host.css';\n");
  return entries;
}
if (process.argv[1]?.endsWith("style-entries.mjs")) {
  const folder = new URL("./styles/", import.meta.url);
  await mkdir(folder, { recursive: true });
  for (const [name, css] of await styleEntries()) await writeFile(new URL(name, folder), css);
}
