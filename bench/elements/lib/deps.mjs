// The benches share one install: bench/dashboards. Nothing here has a package.json of its own.
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

export const here = fileURLToPath(new URL("../", import.meta.url));
export const home = fileURLToPath(new URL("../../dashboards/package.json", import.meta.url));
const near = createRequire(home);

export async function load(name) {
  try { return await import(pathToFileURL(near.resolve(name))); }
  catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    console.error(`${name} is not installed. Run: npm ci --prefix bench/dashboards`);
    process.exit(2);
  }
}
