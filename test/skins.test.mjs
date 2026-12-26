import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { bare, skins } from "../adapters/skins.mjs";

const src = new URL("../src/", import.meta.url), read = name => readFileSync(new URL(name, src), "utf8"), names = readdirSync(new URL("skins/", src)).filter(name => name.endsWith(".css"));

test("what the skins share is up to date", async () => {
  for (const [name, css] of await skins()) assert.equal(read(name), css, name + ": run node adapters/skins.mjs");
});

test("a skin sets only variables that the kit or the skin itself reads, and brings the fonts it names", () => {
  const kit = readdirSync(src).filter(name => name.endsWith(".css") && name !== "skins.css").map(read).join("\n");
  for (const name of names) {
    const css = read("skins/" + name);
    for (const [, variable] of css.matchAll(/[;{\s](--[\w-]+):/g)) assert.ok(kit.includes(`var(${variable}`) || kit.includes(variable + ":") || css.includes(`var(${variable})`), `${name}: nobody reads ${variable}`);
    for (const [, font] of css.matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(new URL("skins/" + font, src)), `${name}: ${font}`);
  }
});

test("the default colours are weaker than any skin, so the order of the files does not matter", () => {
  const rules = read("tokens.css").replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{}]+(?=\{)/g).map(rule => rule.trim());
  assert.deepEqual(rules.filter(rule => !rule.startsWith(":where(") && !rule.startsWith("@")), []);
});

/* Colours, as far as the skins write them: hex, var() and the two switches. */
const resolve = (vars, value, dark) => {
  for (let round = 0; round < 8 && value?.includes("var("); round++) value = value
    .replace(/var\(--kit-(dark|light),(#\w+)\)/g, (_, mode, colour) => (mode === "dark") === dark ? colour : "")
    .replace(/var\((--(?!kit-dark|kit-light)[\w-]+)\)/g, (_, name) => vars.get(name) ?? "");
  return value?.trim();
};
const light = hex => { const full = hex.length === 4 ? [...hex.slice(1)].map(c => c + c).join("") : hex.slice(1, 7), [r, g, b] = [0, 2, 4].map(at => { const c = parseInt(full.slice(at, at + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

test("words of every skin can be read in both themes (4.5:1)", () => {
  const pairs = [["--ink", "--background"], ["--ink", "--sheet"], ["--ink", "--field-bg"], ["--muted", "--background"], ["--muted", "--sheet"], ["--accent", "--sheet"], ["--positive", "--sheet"], ["--negative", "--sheet"], ["--kit-on-solid", "--kit-solid"], ["--kit-on-pick", "--kit-pick"], ["--kit-on-sticker", "--kit-sticker"], ["--kit-eyebrow-ink", "--sheet"]];
  let asked = 0;
  for (const name of names) for (const dark of [true, false]) {
    const vars = new Map([...bare(read("skins/" + name)).matchAll(/(--[\w-]+):([^;}]*)/g)].map(match => [match[1], match[2]]));
    for (const [words, under] of pairs) {
      const [a, b] = [words, under].map(key => resolve(vars, vars.get(key), dark));
      if (![a, b].every(value => /^#(\w{3}|\w{6})$/.test(value ?? ""))) continue;  // see-through, or left to the kit
      asked++; assert.ok(contrast(a, b) >= 4.5, `${name} ${dark ? "dark" : "light"}: ${words} on ${under} is ${contrast(a, b).toFixed(2)}`);
    }
  }
  assert.ok(asked > 120, `only ${asked} pairs were compared`);
});

test("a field of vintage-cinema has an outline that can be seen in both themes (3:1)", () => {
  const vars = new Map([...bare(read("skins/vintage-cinema.css")).matchAll(/(--[\w-]+):([^;}]*)/g)].map(match => [match[1], match[2]]));
  for (const dark of [true, false]) for (const under of ["--field-bg", "--sheet"]) {
    const [edge, ground] = ["--kit-edge", under].map(key => resolve(vars, vars.get(key), dark));
    assert.ok(contrast(edge, ground) >= 3, `${dark ? "dark" : "light"}: on ${under} it is ${contrast(edge, ground).toFixed(2)}`);
  }
});
