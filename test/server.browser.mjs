// node test/server.browser.mjs: renders every block on a server, then lets the browser take the page over.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import solid from "vite-plugin-solid";
import { onEveryScreen, root } from "./browser.mjs";

// The server lives forty days ago and speaks no language, the page is in American English: weeks begin on another day there.
const here = render => {
  const now = Date;
  globalThis.Date = class extends now { constructor(...given) { if (given.length) super(...given); else super(now.now() - 40 * 86_400_000); } };
  try { return render(); } finally { globalThis.Date = now; }
};
// Inside the checkout, so that the built file finds solid-js.
const out = await mkdtemp(join(root, "node_modules", ".solid-kit-server-"));
try {
  await build({ root, configFile: false, logLevel: "warn", plugins: [solid({ ssr: true, solid: { hydratable: true } })], build: { ssr: resolve(root, "test/server-entry.tsx"), outDir: out, emptyOutDir: true, minify: false } });
  const { page: render, open } = await import(pathToFileURL(join(out, "server-entry.js")).href), { app, head } = here(render);
  assert.equal(typeof globalThis.document, "undefined");
  for (const text of ["kit-card own", 'data-slot="footer"', "kit-calendar", "kit-bubble"]) assert.ok(app.includes(text), text);
  assert.equal(app.includes("kit-popover-panel"), false, "closed panels are not in the HTML");
  for (const html of open()) assert.match(html, /own/);
  console.log(`Server: every block rendered without a browser, ${(app.length / 1024).toFixed(0)} kB of HTML`);
  await onEveryScreen("server.html", async (page, profile) => {
    const taken = await page.waitForFunction(() => window.taken).then(handle => handle.jsonValue());
    assert.equal(taken.same, true, "the browser keeps the elements the server made");
    assert.equal(taken.after, taken.before);
    assert.deepEqual(taken.hostile, [`"></i><img src=x onerror="hurt()">`, 0], "words of a user stay words in an attribute");
    assert.deepEqual(taken.dressed, [], "parts are in the HTML of the server and stay in the page");
    const today = page.getByRole("group", { name: "Today" }), day = await page.evaluate(() => { const now = new Date(); return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, "0")).join("-"); });
    assert.equal(await today.locator("[aria-current=date]").getAttribute("data-day"), day, "the day of the browser, not of the server");
    assert.equal(await today.getByRole("columnheader").first().getAttribute("abbr"), "Sunday");
    const list = today.getByRole("combobox", { name: "Month" });
    await list.selectOption("03");
    assert.equal(await list.inputValue(), "03"); await today.locator('[data-day$="-03-31"]').waitFor();
    const ranks = page.locator("#live-ranks tbody td");
    const first = await ranks.first().elementHandle();
    assert.deepEqual(await ranks.allTextContents(), ["1. Łódź", "2. Berlin"]);
    await page.getByRole("button", { name: "Count 0" }).click();
    assert.deepEqual(await ranks.allTextContents(), ["1. Berlin", "2. Warsaw", "3. Rome"]);
    assert.ok(await ranks.nth(1).evaluate((now, old) => now === old, first));
    await page.getByRole("button", { name: "Count 1" }).click();
    assert.deepEqual(await ranks.allTextContents(), ["Empty"]);
    await page.getByRole("heading", { name: "Live 2" }).waitFor(); await page.getByText("Two", { exact: true }).waitFor();
    await page.getByRole("combobox", { name: "Live city" }).click(); await page.getByRole("option", { name: "Berlin" }).click();
    assert.equal(await page.getByRole("combobox", { name: "Live city" }).innerText(), "Berlin");
    await page.getByRole("button", { name: "Open live" }).click(); await page.getByRole("button", { name: "Close live" }).click();
    assert.equal(await page.getByRole("dialog").count(), 0);
    console.log(`Server: ${profile} took over ${taken.before} elements and works`);
  }, { hydratable: true, html: async text => text.replace("<!--head-->", head).replace("<!--app-->", app) });
} finally { await rm(out, { force: true, recursive: true }); }
