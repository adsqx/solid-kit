// node adapters/skin-sizes.mjs: what each skin adds to a page, minified and gzipped, and the fonts a Latin page then fetches.
import { readdir, readFile, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { transform } from "esbuild";

const folder = new URL("../src/skins/", import.meta.url);
for (const name of (await readdir(folder)).filter(name => name.endsWith(".css"))) {
  const css = await readFile(new URL(name, folder), "utf8"), { code } = await transform(css, { loader: "css", minify: true });
  const fonts = [...css.matchAll(/url\(([^)]+)\)[^}]*unicode-range:U\+0-FF/g)].map(match => match[1]);
  console.log(name.slice(0, -4).padEnd(16), String(gzipSync(code, { level: 9 }).length).padStart(6), "B css", String((await Promise.all(fonts.map(font => stat(new URL(font, folder))))).reduce((sum, { size }) => sum + size, 0)).padStart(8), "B fonts");
}
