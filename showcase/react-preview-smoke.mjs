import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { components } from "./src/catalog.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, process.env.KIT_ROOT ?? "upstream");
const require = createRequire(resolve(root, "package.json"));
const { chromium, devices } = require("playwright");
const dist = resolve(here, process.env.CATALOG_OUT ?? "dist-catalog", "react-kit");
const js = await readFile(resolve(dist, "assets/previews.js"));
const css = await readFile(resolve(dist, "assets/previews.css"));
const names = components.map(component => component.name).sort();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", args: ["--no-sandbox"] });
try {
  for (const [label, opts] of [["desktop", { viewport: { width: 1440, height: 980 } }], ["mobile", devices["Pixel 7"]]]) {
    const page = await browser.newPage({ ...opts, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", event => { if (event.type() === "error") errors.push(event.text()); });
    await page.route("https://react-kit.fixture.invalid/**", async route => {
      const file = new URL(route.request().url()).pathname;
      if (file === "/assets/previews.js") return route.fulfill({ contentType: "application/javascript", body: js });
      if (file === "/assets/previews.css") return route.fulfill({ contentType: "text/css", body: css });
      return route.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="en" data-theme="dark">
        <head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/assets/previews.css">
        <style>*{box-sizing:border-box}body{font:400 1rem/1.5 system-ui;margin:16px;background:var(--background);color:var(--ink)}main{max-width:32rem}[data-frame="stack"]{display:grid;gap:12px}[data-demo-art]{background:var(--control-active);display:grid;place-items:center}</style></head>
        <body><main></main><script type="module">import * as p from "/assets/previews.js"; window.previews=p;</script></body></html>` });
    });
    await page.goto("https://react-kit.fixture.invalid/");
    await page.waitForFunction(() => window.previews);
    assert.deepEqual(await page.evaluate(() => window.previews.coverage), names);
    async function open(name) {
      await page.evaluate(name => {
        window.stopReactPreview?.();
        window.stopReactPreview = window.previews.mountPreview(document.querySelector("main"), name);
        const code = window.previews.usage(name);
        if (!code.includes("export function Example") || !code.includes("@adsq/solid-kit/react")) throw Error("Invalid snippet " + name);
        if (!document.querySelector("main").firstElementChild) throw Error("Nothing rendered " + name);
      }, name);
    }
    for (const name of names) {
      await open(name);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${label}: ${name} overflows`);
    }
    const changed = async (target, action) => { await action; await target.waitFor({ state: "visible" }); };
    await open("KitButton");
    await changed(page.getByRole("button", { name: "Saved", exact: true }), page.getByRole("button", { name: "Save changes" }).click());
    await open("Dialog");
    const trigger = page.getByRole("button", { name: "Open preview" });
    await trigger.click();
    await page.getByRole("dialog", { name: "Workspace" }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "detached" });
    await page.waitForFunction(() => document.activeElement?.textContent === "Open preview");
    await open("Tabs");
    await page.getByRole("tab", { name: "Activity" }).click();
    assert.equal(await page.getByRole("tab", { name: "Activity" }).getAttribute("aria-selected"), "true");
    await page.getByRole("tabpanel").getByText("Recent activity.").waitFor();
    await open("TextField");
    const field = page.getByRole("textbox", { name: "Workspace" });
    assert.equal(await field.inputValue(), "Studio");
    await field.fill("Atlas");
    assert.equal(await field.inputValue(), "Atlas");
    await open("Combobox");
    const combo = page.getByRole("combobox");
    await combo.fill("lab");
    await page.getByRole("option", { name: "Labs" }).click();
    assert.equal(await combo.inputValue(), "Labs");
    await open("MenuItem");
    await page.getByRole("button", { name: "Actions" }).click();
    await page.getByRole("menuitem", { name: "Rename" }).click();
    await page.getByRole("status").getByText("Rename").waitFor();
    await open("ChatInput");
    await page.getByRole("textbox", { name: "Compose" }).fill("Hello");
    await page.keyboard.press("Enter");
    await page.getByRole("status").getByText("Local message: Hello").waitFor();
    await open("DataTable");
    const rowNames = () => page.getByRole("row").locator("td:first-child").allTextContents();
    assert.deepEqual(await rowNames(), ["Atlas", "Beacon", "Cedar"]);
    await page.getByRole("button", { name: "Status" }).click();
    assert.deepEqual(await rowNames(), ["Cedar", "Beacon", "Atlas"]);
    await open("VirtualList");
    const rows = page.getByRole("region", { name: "Items" });
    assert.ok(await rows.getByRole("listitem").count() < 30);
    await rows.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await rows.getByText("Item 80", { exact: true }).waitFor();
    await open("Questionnaire");
    await page.getByRole("textbox", { name: "Workspace name" }).fill("Studio");
    await changed(page.locator("output").getByText("Studio", { exact: true }), page.getByRole("button", { name: "Done" }).click());
    await open("Toaster");
    await page.getByRole("button", { name: "Show notification" }).click();
    await page.getByText("Changes saved").waitFor();
    await open("Notifications");
    await page.getByRole("button", { name: "Notifications", exact: true }).click();
    await page.getByText("Design review").waitFor();
    assert.deepEqual(errors, [], label + " runtime errors");
    await page.close();
    console.log(`React Kit ${label}: mounted ${names.length} native examples and passed functional interactions`);
  }
} finally {
  await browser.close();
}
