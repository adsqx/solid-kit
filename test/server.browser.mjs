// node test/server.browser.mjs: renders every block on a server, then lets the browser take the page over.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import solid from "vite-plugin-solid";
import { onEveryScreen, root } from "./browser.mjs";

// Inside the checkout, so that the built file finds solid-js.
const out = await mkdtemp(join(root, "node_modules", ".solid-kit-server-"));
try {
  await build({ root, configFile: false, logLevel: "warn", plugins: [solid({ ssr: true, solid: { hydratable: true } })], build: { ssr: resolve(root, "test/server-entry.tsx"), outDir: out, emptyOutDir: true, minify: false } });
  const { page: render, open } = await import(pathToFileURL(join(out, "server-entry.js")).href), { app, head } = render();
  assert.equal(typeof globalThis.document, "undefined");
  for (const text of ["kit-card own", 'data-slot="footer"', "kit-calendar", "kit-bubble"]) assert.ok(app.includes(text), text);
  assert.equal(app.includes("kit-popover-panel"), false, "closed panels are not in the HTML");
  for (const html of open()) assert.match(html, /own/);
  console.log(`Server: every block rendered without a browser, ${(app.length / 1024).toFixed(0)} kB of HTML`);
  await onEveryScreen("server.html", async (page, profile) => {
    const taken = await page.waitForFunction(() => window.taken).then(handle => handle.jsonValue());
    assert.equal(taken.same, true, "the browser keeps the elements the server made");
    assert.equal(taken.after, taken.before);
    await page.getByRole("button", { name: "Count 0" }).click(); await page.getByRole("button", { name: "Count 1" }).click();
    await page.getByRole("heading", { name: "Live 2" }).waitFor(); await page.getByText("Two", { exact: true }).waitFor();
    await page.getByRole("combobox", { name: "Live city" }).click(); await page.getByRole("option", { name: "Berlin" }).click();
    assert.equal(await page.getByRole("combobox", { name: "Live city" }).innerText(), "Berlin");
    await page.getByRole("button", { name: "Open live" }).click(); await page.getByRole("button", { name: "Close live" }).click();
    assert.equal(await page.getByRole("dialog").count(), 0);
    console.log(`Server: ${profile} took over ${taken.before} elements and works`);
  }, { hydratable: true, html: async text => text.replace("<!--head-->", head).replace("<!--app-->", app) });
} finally { await rm(out, { force: true, recursive: true }); }
