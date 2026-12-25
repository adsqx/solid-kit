// Writes what the skins share. A skin sets only the variables it needs; the first rule of its file clears the ones that any
// other skin sets, so a skin inside a skin starts clean. src/skins.css keeps the three that bring no fonts in one file.
import { readFile, readdir, writeFile } from "node:fs/promises";

const folder = new URL("../src/skins/", import.meta.url), start = ":where([data-skin]) {", together = ["neutral", "terminal", "soft"];
export const bare = css => css.replace(/^:where\(\[data-skin\]\) \{.*\}\n/m, "");
export async function skins() {
  const names = (await readdir(folder)).filter(name => name.endsWith(".css")), files = new Map();
  for (const name of names) files.set(name, bare(await readFile(new URL(name, folder), "utf8")));
  // Only what the blocks read: a variable a skin reads back itself (fintech's ink on its tint) cannot leak into another skin's page.
  const src = new URL("../", folder), kit = (await Promise.all((await readdir(src)).filter(name => name.endsWith(".css") && name !== "skins.css").map(name => readFile(new URL(name, src), "utf8")))).join("\n");
  const set = new Set([...files.values()].flatMap(css => [...css.matchAll(/[;{\s](--kit-[\w-]+):/g)].map(match => match[1])).filter(name => kit.includes(`var(${name}`) || kit.includes(name + ":")));
  const clear = start + "color-scheme:var(--kit-dark,dark) var(--kit-light,light);" + [...set].filter(name => name !== "--kit-dark" && name !== "--kit-light").sort().map(name => name + ":initial;").join("") + "}\n";
  const made = new Map([...files].map(([name, css]) => ["skins/" + name, clear + css]));
  made.set("skins.css", `/* Ready looks. Put data-skin on the page or on any part of it, together with data-theme. Each is only a handful of the
   variables that every block reads: copy one, change the values, and it is yours. More of them, each in a file of its own,
   are in skins/. Made by adapters/skins.mjs.
   var(--kit-dark,…) counts in a dark theme, var(--kit-light,…) in a light one, whichever is the nearest. */
` + clear + together.map(name => files.get(name + ".css")).join(""));
  return made;
}
if (process.argv[1]?.endsWith("skins.mjs")) for (const [name, css] of await skins()) await writeFile(new URL("../" + name, folder), css);
