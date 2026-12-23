// Builds one page of this folder, opens it in Chromium on a desktop and on a phone, and hands each to `run`.
// Test-only Playwright is installed by the dashboard lab, not a component dependency.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import solid from "vite-plugin-solid";

const { chromium, devices } = createRequire(new URL("../bench/dashboards/package.json", import.meta.url))("playwright");
export const root = dirname(dirname(fileURLToPath(import.meta.url)));
const mime = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };

/** @param {string} entry html file in test/  @param {(page: import("playwright").Page, profile: "desktop" | "phone") => Promise<void>} run
 *  `ssr`: compiles for hydration; `html(dist)` may change the built page before it is served. */
export async function onEveryScreen(entry, run, { hydratable = false, html = async text => text } = {}) {
  const dist = await mkdtemp(join(tmpdir(), "solid-kit-test-"));
  let browser, server;
  try {
    await build({ root, configFile: false, base: "./", logLevel: "warn", plugins: [solid(hydratable ? { ssr: true, solid: { hydratable: true } } : {})], build: { outDir: dist, emptyOutDir: true, rollupOptions: { input: resolve(root, "test", entry) } } });
    server = createServer(async (req, res) => {
      try {
        const file = resolve(dist, "." + new URL(req.url, "http://localhost").pathname), inside = relative(dist, file);
        assert.ok(inside && !inside.split(sep).includes(".."));
        const content = await readFile(file);
        res.writeHead(200, { "content-type": mime[extname(file)] ?? "application/octet-stream" }).end(extname(file) === ".html" ? await html(String(content)) : content);
      } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
    });
    await new Promise(done => server.listen(0, "127.0.0.1", done));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--disable-dev-shm-usage"], headless: true });
    // Two pages of one browser do not share focus or state, so the screens run side by side. Both say what is wrong.
    const screens = await Promise.allSettled([["desktop", { viewport: { width: 1440, height: 900 } }], ["phone", devices["Pixel 7"]]].map(async ([profile, options]) => {
      const context = await browser.newContext({ ...options, permissions: ["clipboard-read", "clipboard-write"] }), page = await context.newPage(), errors = [];
      page.setDefaultTimeout(5000);
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error" || message.type() === "warning") errors.push(message.text()); });
      await page.goto("http://127.0.0.1:" + server.address().port + "/test/" + entry);
      await run(page, profile).catch(error => { error.message = profile + ": " + error.message; throw error; });
      assert.deepEqual(errors, [], profile + " errors in the page");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, profile + " page is wider than the screen");
      await context.close();
    }));
    const wrong = screens.flatMap(screen => screen.status === "rejected" ? [screen.reason] : []);
    if (wrong.length > 1) throw new AggregateError(wrong, wrong.map(error => error.message).join("\n"));
    if (wrong.length) throw wrong[0];
  } finally {
    await browser?.close();
    if (server) await new Promise(done => server.close(done));
    await rm(dist, { force: true, recursive: true });
  }
}
export const focused = locator => locator.evaluate(element => document.activeElement === element);
