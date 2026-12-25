// Every word on two whole pages has a contrast of 4.5:1 with what is painted under it. For the skins with gradients, which a test of plain colours cannot read.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ root: fileURLToPath(new URL("../templates", import.meta.url)), configFile: fileURLToPath(new URL("../templates/vite.config.ts", import.meta.url)), server: { port: 0, host: "127.0.0.1" }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }), address = `http://127.0.0.1:${server.httpServer.address().port}`;
const tints = { nitro: ["", "acid", "violet", "teal", "sun", "mono"], hud: [""] }, weak = []; let count = 0;
const look = async (page, skin, theme, width) => {
  const tab = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  for (const tint of tints[skin]) {
    await tab.goto(`${address}/?page=${page}&skin=${skin}&theme=${theme}&tint=${tint}&bar=0`); await tab.waitForSelector("main"); await tab.evaluate(() => document.fonts.ready);
    await tab.addStyleTag({ content: "* {transition:none!important;} .t-console > footer {position:static!important;} .kit-segments {flex-wrap:wrap!important;}" });
    const words = await tab.evaluate(() => {
      const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), all = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT), found = [];
      while (all.nextNode()) {
        const node = all.currentNode, range = document.createRange(); range.selectNodeContents(node);
        const box = range.getBoundingClientRect(), scroll = node.parentElement.closest(".kit-scroll")?.getBoundingClientRect();
        if (!node.data.trim() || !box.width || scroll && box.bottom > scroll.bottom) continue;
        pen.clearRect(0, 0, 1, 1); pen.fillStyle = getComputedStyle(node.parentElement).color; pen.fillRect(0, 0, 1, 1);
        found.push({ word: node.data.trim(), x: box.x, y: box.y + scrollY, width: box.width, height: box.height, ink: [...pen.getImageData(0, 0, 1, 1).data] });
      }
      return found;
    });
    await tab.addStyleTag({ content: "* {color:transparent!important;} svg {visibility:hidden!important;}" });
    const picture = (await tab.screenshot({ fullPage: true })).toString("base64");
    const read = await tab.evaluate(async ({ picture, words }) => {
      const image = new Image(); image.src = "data:image/png;base64," + picture; await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }), pen = canvas.getContext("2d"); pen.drawImage(image, 0, 0);
      const light = colour => colour.map(part => (part /= 255) <= .04045 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4).reduce((sum, part, at) => sum + part * [.2126, .7152, .0722][at], 0);
      return words.map(({ word, x, y, width, height, ink }) => {
        const under = pen.getImageData(x, y, Math.max(1, width), Math.max(1, height)).data; let least = 21;
        for (let at = 0; at < under.length; at += 28) { const back = [...under.slice(at, at + 3)], [high, low] = [light(back.map((part, one) => ink[one] * ink[3] / 255 + part * (1 - ink[3] / 255))), light(back)].sort((a, b) => b - a); least = Math.min(least, (high + .05) / (low + .05)); }
        return [word, Number(least.toFixed(2))];
      });
    }, { picture, words });
    assert.ok(read.length > 20, page + ": the page has words"); count += read.length;
    for (const [word, contrast] of read) if (contrast < 4.5) weak.push([page, skin, tint, theme, width, word, contrast].join(" "));
  }
  await tab.close();
};
try { await Promise.all(["widgets", "console"].flatMap(page => ["nitro", "hud"].flatMap(skin => ["dark", "light"].flatMap(theme => [1280, 390].map(width => () => look(page, skin, theme, width)))))
  .reduce((rows, job, at) => (rows[at % 4] = [...rows[at % 4] ?? [], job], rows), []).map(async row => { for (const job of row) await job(); })); }
finally { await browser.close(); await server.close(); }
assert.deepEqual(weak, []);
console.log(`${count} words on two pages in nitro and hud read well`);
