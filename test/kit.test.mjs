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
  const css = read("src/kit.css"), tokens = read("src/tokens.css");
  const own = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1])), given = new Set(["--columns", "--at", ...own]);
  const missing = [...css.matchAll(/var\((--[\w-]+)\)/g)].map(m => m[1]).filter(name => !given.has(name) && !name.startsWith("--kit-") && !tokens.includes(name + ":"));
  assert.deepEqual([...new Set(missing)], []);
  const light = tokens.slice(tokens.indexOf("[data-theme=light]")), names = text => new Set([...text.matchAll(/(--[\w-]+):/g)].map(m => m[1]));
  assert.deepEqual([...names(tokens.slice(0, tokens.indexOf("[data-theme=light]")))].filter(name => !names(light).has(name)), ["--card-corner"]);
  assert.doesNotMatch(css, /#app/);
});
