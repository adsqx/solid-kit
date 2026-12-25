// npx vite build templates && node showcase/shots.mjs: the pictures of the templates for the front page, as WebP.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = fileURLToPath(new URL("../dist/templates", import.meta.url)), types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const server = createServer(async (ask, answer) => { const path = new URL(ask.url, "http://x").pathname; try { answer.writeHead(200, { "content-type": types[extname(path)] ?? "text/html" }).end(await readFile(resolve(root, "." + (path === "/" ? "/index.html" : path)))); } catch { answer.writeHead(404).end(); } });
await new Promise(done => server.listen(0, "127.0.0.1", done));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const [page, skin, theme] of [["bank", "elegant", "light"], ["landing", "fintech", "light"], ["chat", "future", "dark"], ["console", "hud", "dark"], ["widgets", "nitro", "dark"], ["settings", "vintage-cinema", "light"], ["login", "fintech", "dark"]]) {
    const tab = await browser.newPage({ viewport: { width: 1360, height: 900 }, reducedMotion: "reduce" });
    await tab.goto(`http://127.0.0.1:${server.address().port}/?page=${page}&skin=${skin}&theme=${theme}&bar=0`);
    await tab.evaluate(() => document.fonts.ready); await tab.waitForTimeout(500);
    // Chromium writes WebP itself, so no image library is needed.
    const picture = (await tab.screenshot()).toString("base64");
    const webp = await tab.evaluate(async picture => { const image = new Image(); image.src = "data:image/png;base64," + picture; await image.decode(); const canvas = document.createElement("canvas"); canvas.width = 1360; canvas.height = 900; canvas.getContext("2d").drawImage(image, 0, 0); return canvas.toDataURL("image/webp", .8).split(",")[1]; }, picture);
    await writeFile(new URL(`src/shots/${page}.webp`, import.meta.url), Buffer.from(webp, "base64")); console.log(page, Math.round(webp.length * .75 / 1000), "kB"); await tab.close();
  }
} finally { await browser.close(); server.close(); }
