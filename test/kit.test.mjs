import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { drawn } from "../src/coins.ts";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");

test("every coin said to have a mark has a file, and the files are plain pictures", () => {
  const files = readdirSync(new URL("../coins/", import.meta.url)).filter(name => name.endsWith(".svg"));
  assert.deepEqual(files.map(name => name.slice(0, -4)).sort(), [...drawn].sort());
  for (const name of files) {
    const svg = read("coins/" + name);
    assert.match(svg, /^<svg[^>]*viewBox/, name);
    assert.doesNotMatch(svg, /<script|\bon\w+=|<image|foreignObject|href=/i, name);
  }
});

test("the styles need nothing from the page that tokens.css does not list", () => {
  const css = readdirSync(new URL("../src/", import.meta.url)).filter(name => name.endsWith(".css") && !["tokens.css", "skins.css"].includes(name)).map(name => read("src/" + name)).join("\n"), tokens = read("src/tokens.css");
  const own = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1])), given = new Set(["--columns", "--at", "--lines", "--size", "--zero", ...own]);
  const missing = [...css.matchAll(/var\((--[\w-]+)\)/g)].map(m => m[1]).filter(name => !given.has(name) && !name.startsWith("--kit-") && !tokens.includes(name + ":"));
  assert.deepEqual([...new Set(missing)], []);
  const light = tokens.slice(tokens.indexOf("[data-theme=light]")), names = text => new Set([...text.matchAll(/(--[\w-]+):/g)].map(m => m[1]));
  assert.deepEqual([...names(tokens.slice(0, tokens.indexOf("[data-theme=light]")))].filter(name => !names(light).has(name)), ["--card-corner"]);
  assert.doesNotMatch(css, /#app/);
});

test("each module brings its own styles, and asks for no animation that is defined elsewhere", () => {
  const files = readdirSync(new URL("../src/", import.meta.url)), css = files.filter(name => name.endsWith(".css"));
  const made = new Map(css.flatMap(name => [...read("src/" + name).matchAll(/@keyframes ([\w-]+)/g)].map(match => [match[1], name])));
  const imports = name => [...read("src/" + name).matchAll(/from "\.\/([\w-]+)"|import "\.\/([\w-]+\.css)"/g)].map(match => match[2] ?? ["tsx", "ts"].map(end => match[1] + "." + end).find(file => files.includes(file)));
  const reach = (name, seen = new Set()) => { if (!name || seen.has(name)) return seen; seen.add(name); if (!name.endsWith(".css")) for (const next of imports(name)) reach(next, seen); return seen; };
  for (const sheet of css) for (const [, name] of read("src/" + sheet).matchAll(/animation(?:-name)?:([\w-]+)/g)) {
    if (name === "none" || made.get(name) === sheet) continue;
    assert.ok(made.has(name), `${sheet}: nobody defines ${name}`);
    for (const user of files.filter(file => file.endsWith(".tsx") && file !== "index.tsx" && imports(file).includes(sheet))) assert.ok(reach(user).has(made.get(name)), `${user} uses ${name} but does not load ${made.get(name)}`);
  }
});

test("a skin changes only variables that the kit reads", () => {
  const used = readdirSync(new URL("../src/", import.meta.url)).filter(name => name.endsWith(".css") && name !== "skins.css").map(name => read("src/" + name)).join("\n");
  for (const [, name] of read("src/skins.css").matchAll(/[;{\s](--[\w-]+):/g)) assert.ok(used.includes(`var(${name}`) || used.includes(name + ":"), name);
});
