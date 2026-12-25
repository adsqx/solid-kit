import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { components } from "./src/catalog.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "package.json"));
const { build } = require("esbuild");
const { chromium, devices } = require("playwright");
const version = JSON.parse(await readFile(join(root,"package.json"), "utf8")).version;
const archive = resolve(process.argv[2] ?? join(root, "dist/catalogs/react-kit/downloads", "adsq-react-kit-" + version + ".tgz"));
const stage = await mkdtemp(join(tmpdir(), "react-kit-consumer-"));
let browser;
let server;
try {
  await writeFile(join(stage, "package.json"), JSON.stringify({ private: true, type: "module" }));
  execFileSync("npm", ["install", "--cache", join(stage, ".npm-cache"), "--offline", "--ignore-scripts", "--legacy-peer-deps", "--no-audit", "--no-fund", archive], { cwd: stage, stdio: "inherit", shell: process.platform === "win32" });
  for (const dep of ["react", "react-dom", "@types/react", "@types/react-dom"]) {
    const target = join(stage, "node_modules", dep);
    await mkdir(dirname(target), { recursive: true });
    await symlink(join(root, "node_modules", dep), target, "junction");
  }
  const lines = [
    'import { createElement, useState } from "react";',
    'import { createRoot } from "react-dom/client";',
    'import { Kbd, KitButton } from "@adsq/react-kit";',
    'import "@adsq/react-kit/styles.css";',
    'function App() {',
    '  const [active, setActive] = useState(false);',
    '  return <main><Kbd>⌘ K</Kbd><KitButton onClick={() => setActive(true)}>{active ? "Saved" : "Save"}</KitButton></main>;',
    '}',
    'createRoot(document.getElementById("app")!).render(createElement(App));',
  ];
  await writeFile(join(stage, "app.tsx"), lines.join("\n"));
  const fixtures = ["app.tsx"];
  if (process.argv[3]) {
    const snippets = JSON.parse(await readFile(resolve(process.argv[3]), "utf8"));
    assert.deepEqual(Object.keys(snippets).sort(), components.map(item => item.name).sort());
    await mkdir(join(stage, "examples"), { recursive: true });
    for (const { name } of components) {
      const file = "examples/" + name + ".tsx";
      const code = snippets[name];
      assert(typeof code === "string" && code.includes('@adsq/react-kit') && !code.includes('@adsq/solid-kit'), name + " must use the installed React package");
      await writeFile(join(stage, file), code);
      fixtures.push(file);
    }
  }
  execFileSync(process.execPath, [
    require.resolve("typescript/bin/tsc"), "--noEmit", "--noUncheckedSideEffectImports",
    "--strict", "--exactOptionalPropertyTypes", "--noUncheckedIndexedAccess",
    "--noPropertyAccessFromIndexSignature", "--noUnusedLocals", "--skipLibCheck",
    "--target", "es2022", "--jsx", "react-jsx", "--module", "nodenext", ...fixtures,
  ], { cwd: stage, stdio: "inherit" });
  if (fixtures.length > 1) console.log("Strict packed React Kit examples:", fixtures.length - 1);
  const exportsJson = execFileSync(process.execPath, ["--input-type=module", "-e", 'import * as kit from "@adsq/react-kit"; console.log(JSON.stringify(Object.keys(kit)));'], { cwd: stage, encoding: "utf8" });
  const available = new Set(JSON.parse(exportsJson));
  assert.deepEqual(components.map(item => item.name).filter(name => !available.has(name)), []);
  const html = execFileSync(process.execPath, ["--input-type=module", "-e", 'import { createElement as h } from "react"; import { renderToStaticMarkup } from "react-dom/server"; import { Kbd } from "@adsq/react-kit"; console.log(renderToStaticMarkup(h(Kbd, null, "⌘ K")));'], { cwd: stage, encoding: "utf8" });
  assert.match(html, /<kbd[^>]*>⌘ K<\/kbd>/);
  const built = await build({ absWorkingDir: stage, entryPoints: ["app.tsx"], outdir: stage, bundle: true, write: false, format: "esm", jsx: "automatic", platform: "browser", minify: true, metafile: true });
  assert(!Object.keys(built.metafile.inputs).some(path => /node_modules\/(solid-js|@angular)\//.test(path)));
  // A file of components/ brings its own styles, also through a file that re-exports it, and also in Rollup, which drops what has no side effects.
  await writeFile(join(stage, "parts.ts"), 'export { KitButton } from "@adsq/react-kit/components/button"; export * from "@adsq/react-kit/components/card";');
  await writeFile(join(stage, "one.tsx"), 'import { KitButton } from "./parts"; import { Badge } from "@adsq/react-kit/components/values"; console.log(KitButton, Badge);');
  const { build: vite } = await import("vite");
  const [bundle] = [await vite({ root: stage, configFile: false, logLevel: "silent", build: { write: false, rollupOptions: { input: join(stage, "one.tsx") } } })].flat();
  const css = bundle.output.filter(file => file.fileName.endsWith(".css")).map(file => file.source).join("");
  for (const part of [".kit-button", ".kit-badge", ".kit-card"]) assert(css.includes(part), "components/* lost the styles of " + part);
  assert(!css.includes(".kit-calendar"), "only the imported parts bring styles");
  const outputs = new Map(built.outputFiles.map(file => [file.path.slice(stage.length), file.contents]));
  server = createServer((req, res) => {
    if (req.url === "/") {
      res.setHeader("content-type", "text/html;charset=utf-8");
      res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/app.css"><div id="app"></div><script type="module" src="/app.js"></script>');
    } else if (outputs.has(req.url)) {
      res.setHeader("content-type", req.url.endsWith(".css") ? "text/css" : "text/javascript");
      res.end(outputs.get(req.url));
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
  for (const options of [{ viewport: { width: 1440, height: 900 } }, devices["Pixel 7"]]) {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    const browserErrors = [];
    page.on("pageerror", error => browserErrors.push(error.message));
    await page.goto("http://127.0.0.1:" + server.address().port);
    const shortcut = page.locator("kbd");
    assert.equal(await shortcut.textContent(), "⌘ K");
    assert.equal(await shortcut.evaluate(el => getComputedStyle(el).borderTopStyle), "solid");
    await page.getByRole("button", { name: "Save" }).click();
    assert.equal(await page.getByRole("button", { name: "Saved" }).count(), 1);
    assert.deepEqual(browserErrors, []);
    await context.close();
  }
  console.log("Published-format React package: offline consumer install, all catalog exports, strict NodeNext TypeScript, Node SSR, component CSS, React click on desktop and Pixel 7 emulation passed.");
} finally {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await rm(stage, { recursive: true, force: true });
}
