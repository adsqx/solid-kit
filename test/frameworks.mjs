// Runs one check in Solid, React and Angular, on a desktop and a phone. Run after `npm run build:angular`.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";
import { chromium, devices } from "playwright";

const root = fileURLToPath(new URL("../", import.meta.url)), require = createRequire(root + "package.json");
const solidPreset = require.resolve("babel-preset-solid", { paths: [require.resolve("vite-plugin-solid")] });
const solidJsx = { name: "solid-jsx", setup(run) {
  run.onLoad({ filter: /\.tsx$/ }, async ({ path }) => {
    const { transformAsync } = require("@babel/core");
    const jsx = (await transform(await readFile(path, "utf8"), { loader: "tsx", jsx: "preserve" })).code;
    return { loader: "js", contents: (await transformAsync(jsx, { filename: path + ".jsx", babelrc: false, configFile: false, presets: [solidPreset] })).code };
  });
} };

/** `fixtures` mounts the same thing in each framework and puts `window.set` on the page. */
export async function frameworks(name, fixtures, check) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
  try {
    for (const [framework, code] of Object.entries(fixtures)) {
      const { outputFiles } = await build({
        stdin: { contents: code, resolveDir: root, sourcefile: framework + "-fixture.tsx", loader: "tsx" },
        bundle: true, write: false, outdir: "out", format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' },
        plugins: framework === "solid" ? [solidJsx] : [], logLevel: "warning",
      });
      const styles = framework === "angular" ? (await build({ entryPoints: [root + "adapters/angular/styles.css"], bundle: true, write: false })).outputFiles[0].text : outputFiles.find(file => file.path.endsWith(".css"))?.text ?? "";
      const script = outputFiles.find(file => file.path.endsWith(".js")).text, css = (await readFile(root + "src/tokens.css", "utf8")) + styles;
      for (const [screen, options] of [["desktop", { viewport: { width: 900, height: 900 } }], ["phone", devices["Pixel 7"]]]) {
        const context = await browser.newContext(options), page = await context.newPage(), errors = [], where = framework + " " + screen + ": ";
        page.on("pageerror", error => errors.push(error.message));
        page.on("console", message => message.type() === "error" && errors.push(message.text()));
        await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}\nbody{background:var(--background);color:var(--ink);font:15px system-ui;padding:1rem}</style><div id="app"></div><app-root></app-root>`);
        await page.addScriptTag({ content: script });
        await page.waitForFunction(() => window.set);
        await check(page, where, screen);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, where + "nothing is wider than the screen");
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-${framework}-${screen}.png`, fullPage: true });
        assert.deepEqual(errors, [], where);
        await context.close();
      }
      console.log(`${framework}: ${name} passed on a desktop and a phone`);
    }
  } finally { await browser.close(); }
}
