import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { styleEntries } from "../adapters/angular/style-entries.mjs";
import { styleGraph } from "../adapters/styles-graph.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), { exports } = JSON.parse(await readFile(root + "package.json", "utf8"));
const file = (key, name) => root + exports[key].default.replace("*", name);
const sheets = async (entry) => {
  const { outputFiles } = await build({ entryPoints: [entry], bundle: true, write: false, outdir: "out", jsx: "preserve", format: "esm", logLevel: "silent", packages: "external" });
  const css = outputFiles.find(output => output.path.endsWith(".css"))?.text ?? "";
  return [...new Set([...css.matchAll(/^\/\* [^*]*?([\w-]+\.css) \*\/$/gm)].map(match => match[1]))].sort();
};

test("an import of one part brings only the styles of that part", async () => {
  const graph = await styleGraph();
  for (const key of ["./components/*", "./react/*"]) {
    assert.deepEqual(await sheets(file(key, "button")), ["button.css"], key);
    assert.deepEqual(await sheets(file(key, "values")), ["badge.css", "values.css", "wait.css"], key);
    for (const name of ["select", "chat", "window", "data"]) assert.deepEqual(await sheets(file(key, name)), [...graph.get(name)].sort(), key + " " + name);
  }
});

test("Angular's sheets for one part are up to date", async () => {
  const made = await styleEntries(), folder = root + "adapters/angular/styles/";
  assert.deepEqual((await readdir(folder)).sort(), [...made.keys()].sort());
  for (const [name, css] of made) assert.equal(await readFile(folder + name, "utf8"), css, name + ": run node adapters/angular/style-entries.mjs");
});

test("Angular's sheets for one part style every class the component of that name writes", async () => {
  const read = name => readFile(root + name, "utf8"), graph = await styleGraph(), styled = new Map(), moduleOf = new Map();
  for (const sheet of (await readdir(root + "src")).filter(name => name.endsWith(".css") && !["skins.css", "tokens.css"].includes(name)))
    for (const [, name] of (await read("src/" + sheet)).matchAll(/\.(kit-[a-z0-9-]*[a-z0-9])/g)) styled.set(name, (styled.get(name) ?? new Set()).add(sheet));
  for (const [, names, module] of (await read("adapters/react/index.tsx")).matchAll(/^export \{([^}]+)\} from "\.\/(\w+)"/gm))
    for (const name of names.split(",")) moduleOf.set(name.trim(), module);
  for (const file of (await readdir(root + "adapters/angular")).filter(name => name.endsWith(".ts") && name !== "bench.ts")) {
    const code = await read("adapters/angular/" + file);
    for (const match of code.matchAll(/export class (\w+)/g)) {
      const start = Math.max(code.lastIndexOf("@Component", match.index), code.lastIndexOf("@Directive", match.index));
      const have = graph.get(moduleOf.get(match[1])) ?? [];
      for (const [, name] of code.slice(start, match.index).matchAll(/(?<![\w-])(kit-[a-z0-9-]*[a-z0-9])(?![\w-]|\.)/g))
        if (styled.has(name)) assert.ok([...styled.get(name)].some(sheet => have.includes(sheet)), `${file} ${match[1]}: .${name} is in ${[...styled.get(name)]}`);
    }
  }
});

test("Angular's full sheet has every sheet that a part needs", async () => {
  const all = await readFile(root + "adapters/angular/styles.css", "utf8");
  const needed = new Set([...(await styleGraph()).values()].flat());
  assert.deepEqual([...needed].filter(sheet => !all.includes(`/src/${sheet}'`)), []);
});
