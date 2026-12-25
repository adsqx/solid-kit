// Writes stand-ins into the skins that bring typefaces: a font every system has, stretched to take the room of the one
// that is still on its way, so nothing moves when it arrives. Measured in Chromium against Arial, Times and Courier or their
// metric twins (Liberation). Other alphabets go on to the next font of the list, which is not stretched. node adapters/stand-ins.mjs, then node adapters/skins.mjs. CHROMIUM_PATH as in the tests.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const folder = new URL("../src/skins/", import.meta.url), mark = "/* Stand-ins, made by adapters/stand-ins.mjs. */";
const systems = {
  sans: [["Arial", "ArialMT", "Liberation Sans", "Roboto"], ["Arial Bold", "Arial-BoldMT", "Liberation Sans Bold", "Roboto Bold"]],
  serif: [["Times New Roman", "TimesNewRomanPSMT", "Liberation Serif", "Noto Serif"], ["Times New Roman Bold", "TimesNewRomanPS-BoldMT", "Liberation Serif Bold", "Noto Serif Bold"]],
  mono: [["Courier New", "CourierNewPSMT", "Liberation Mono"], ["Courier New Bold", "CourierNewPS-BoldMT", "Liberation Mono Bold"]],
};
const text = "The quick brown fox jumps over the lazy dog. Zażółć gęślą jaźń, 1234567890 — a table of orders, a heading and a price of 49.50 for everyone who reads it.";
const kindOf = family => /mono/i.test(family) ? "mono" : /serif/i.test(family) && !/sans/i.test(family) ? "serif" : "sans";
const local = names => names.map(name => `local("${name}")`).join(","), one = value => +(value * 100).toFixed(1) + "%";

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
try {
  const page = await browser.newPage();
  for (const name of (await readdir(folder)).filter(name => name.endsWith(".css"))) {
    const css = (await readFile(new URL(name, folder), "utf8")).split("\n").filter(line => !line.startsWith(mark) && !line.includes(' stand-in";src:')).join("\n");
    const faces = [...css.matchAll(/@font-face \{font-family:"?([^";]+)"?;src:url\(([^)]+)\)[^}]*?(?:font-weight:([\d ]+);)?font-display/g)].map(([, family, url, weight]) => ({ family, url, weight: (weight ?? "400").split(" ").map(Number) }));
    if (!faces.length) continue;
    let done = css; const rules = [];
    for (const family of new Set(faces.map(face => face.family))) {
      const own = faces.filter(face => face.family === family), low = Math.min(...own.flatMap(face => face.weight)), high = Math.max(...own.flatMap(face => face.weight)), kind = kindOf(family);
      const files = await Promise.all(own.map(async face => ({ weight: face.weight.join(" "), data: (await readFile(new URL(face.url, folder))).toString("base64") })));
      // One line for a face with one weight; else one for reading and one for headings.
      // A display face comes in one weight and stands for a heading: the bold system font is the nearer one, unless it is a light serif.
      const parts = low === high ? [{ weight: low, bold: kind !== "serif" }] : [{ weight: 400, bold: false, range: "100 500" }, { weight: 700, bold: true, range: "501 900" }];
      for (const part of parts) {
        const measured = await page.evaluate(async ({ files, part, system, text }) => {
          const all = [...files.map(file => new FontFace("measured", `url(data:font/woff2;base64,${file.data})`, { weight: file.weight })), new FontFace("system", system)];
          // The first file has the letters of the text; the second only its accents.
          for (const face of all) { await face.load(); }
          document.fonts.clear(); document.fonts.add(all.at(-1)); document.fonts.add(all[0]);
          const pen = document.createElement("canvas").getContext("2d"), of = font => { pen.font = font; const m = pen.measureText(text); return { width: m.width, up: m.fontBoundingBoxAscent / 100, down: m.fontBoundingBoxDescent / 100 }; };
          const plain = text.normalize("NFD").replace(/[^\x20-\x7e]/g, ""); text = plain;
          const line = document.body.appendChild(document.createElement("div")); line.textContent = "x"; line.style.cssText = `font:${part.weight} 100px/normal measured`;
          const face = of(`${part.weight} 100px measured`), gap = Math.max(0, line.offsetHeight / 100 - face.up - face.down); line.remove();
          return [{ ...face, gap: gap < .02 ? 0 : gap }, of("100px system")];
        }, { files, part, system: local(systems[kind][+part.bold]), text });
        const [face, system] = measured, size = face.width / system.width;
        rules.push(`@font-face {font-family:"${family} stand-in";src:${local(systems[kind][+part.bold])};${part.range ? `font-weight:${part.range};` : ""}size-adjust:${one(size)};ascent-override:${one(face.up / size)};descent-override:${one(face.down / size)};line-gap-override:${one(face.gap / size)};unicode-range:U+0-2BA,U+1E00-1EFF,U+2000-206F,U+20AC,U+2122;}`);
      }
      const named = new RegExp(`((?:font-family|--[\\w-]+):(?:[^;{}]*,)?)("${family}"|${/^\w+$/.test(family) ? family : "(?!)"})(?:,"${family} stand-in")?(,)`, "g");
      done = done.replace(/@font-face[^}]*\}|[^@]+|@/g, piece => piece.startsWith("@font-face") ? piece : piece.replace(named, `$1$2,"${family} stand-in"$3`));
    }
    const lines = done.split("\n"), last = lines.findLastIndex(line => line.startsWith("@font-face"));
    lines.splice(last + 1, 0, mark, ...rules);
    await writeFile(new URL(name, folder), lines.join("\n"));
    console.log(name, rules.length);
  }
} finally { await browser.close(); }
