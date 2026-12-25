// Which style sheets each React module brings, read from its imports. The Angular per-part sheets and the React package
// entries are made from this, so that all three frameworks cut the styles the same way.
import { readFile, readdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const react = fileURLToPath(new URL("./react/", import.meta.url));
const source = async path => { for (const extension of [".tsx", ".ts"]) try { return [path + extension, await readFile(path + extension, "utf8")]; } catch {} throw Error("No module " + path); };

/** Module name to the names of its style sheets in src/, dependencies first. */
export async function styleGraph() {
  const modules = (await readdir(react)).filter(name => name.endsWith(".tsx") && name !== "index.tsx").map(name => name.slice(0, -4)).sort();
  const graph = new Map();
  for (const name of modules) {
    const sheets = new Set(), seen = new Set();
    const walk = async path => {
      if (seen.has(path)) return;
      seen.add(path);
      const [file, code] = await source(path);
      for (const [, from] of code.matchAll(/^(?:import|export)\s(?:(?!\btype\b)[^"';]*?from\s+)?"(\.[^"]+)"/gm)) {
        if (from.endsWith(".css")) sheets.add(from.slice(from.lastIndexOf("/") + 1));
        else if (!from.includes("../src/")) await walk(resolve(dirname(file), from));
      }
    };
    await walk(resolve(react, name));
    graph.set(name, [...sheets]);
  }
  return graph;
}
