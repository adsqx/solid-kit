// A skin's typefaces arrive late: the words that stood there in the system font must not move the page when they do.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { build } from "esbuild";
import { chromium } from "playwright";

const root = new URL("../", import.meta.url), skins = (await readdir(new URL("src/skins/", root))).filter(name => name.endsWith(".css")).map(name => name.slice(0, -4));
const { outputFiles: [{ text: base }] } = await build({ entryPoints: [new URL("adapters/angular/styles.css", root).pathname], bundle: true, write: false, logLevel: "error" });
const words = "Orders came in faster than the roastery could pack them, so the last two pallets leave on Monday. Nobody has to do anything; the table below shows which ones wait.";
const body = `<main style="width:680px;padding:20px;display:grid;gap:16px"><header class="kit-card-head"><div><p class="kit-eyebrow">This week</p><h2 class="kit-heading">Eleven orders wait for Monday</h2></div></header><p>${words}</p>
<h3 class="kit-heading">What leaves first</h3><p><strong>${words}</strong></p><p>${words} ${words}</p><button class="kit-button">Open the list</button></main>`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
try {
  for (const skin of skins) {
    const css = await readFile(new URL(`src/skins/${skin}.css`, root), "utf8");
    if (!css.includes("@font-face")) continue;
    const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
    let free; const held = new Promise(done => { free = done; });
    await page.route("http://kit.test/**", async route => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/") return route.fulfill({ contentType: "text/html", body: `<!doctype html><style>${await readFile(new URL("src/tokens.css", root), "utf8")}${base}\n*{transition:none!important}body{margin:0}</style><style>${css}</style><body data-skin="${skin}" data-theme="light">${body}` });
      await held; return route.fulfill({ contentType: "font/woff2", body: await readFile(new URL("src/skins" + path, root)) });
    });
    await page.goto("http://kit.test/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { window.moved = 0; new PerformanceObserver(list => { for (const entry of list.getEntries()) window.moved += entry.value; }).observe({ type: "layout-shift", buffered: true }); });
    // The words are drawn in the stand-in once the browser stops waiting for the typeface.
    await page.waitForTimeout(400);
    const sizes = () => page.locator("main > *").evaluateAll(all => all.map(one => one.offsetHeight)), before = await sizes();
    free(); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200);
    const after = await sizes(), moved = await page.evaluate(() => window.moved);
    console.log(skin, moved.toFixed(4), before.join(" "), "->", after.join(" "));
    assert.ok(await page.evaluate(() => [...document.fonts].some(face => face.status === "loaded" && !face.family.includes("stand-in"))), skin + ": the typeface has arrived");
    assert.ok(moved < .02, `${skin}: the page moves by ${moved} when its typefaces arrive`);
    await page.close();
  }
} finally { await browser.close(); }
