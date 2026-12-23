import { chromium, devices } from "playwright";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { bundle } from "./build.mjs";

const files = await bundle('import { start } from "./tests/app"; start();', { minify: true });
const [server] = await bundle('import { App } from "./tests/app"; import { renderToString } from "react-dom/server"; export const markup = renderToString(<App/>);', {
  platform: "node", format: "cjs", packages: "external", loader: { ".css": "empty" }
});
const output = { exports: {} };
new Function("module", "require", server.text)(output, createRequire(import.meta.url));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--disable-dev-shm-usage"] });
try {
  for (const [mode, options] of [["desktop", { viewport: { width: 1440, height: 900 } }], ["phone", devices["Pixel 7"]]]) {
    const page = await browser.newPage(options);
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", error => { errors.push(error.message); console.error(error); });
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
    await page.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><main>' + output.exports.markup + '</main>');
    await page.addStyleTag({ content: files.find(file => file.path.endsWith(".css")).text });
    const original = await page.locator("#show").elementHandle();
    await page.addScriptTag({ content: files.find(file => file.path.endsWith(".js")).text });
    const field = name => page.getByLabel(name, { exact: true }).first();
    const active = () => page.evaluate(() => document.activeElement?.id);
    const form = () => page.evaluate(() => Object.fromEntries(new FormData(document.querySelector("form"))));
    await page.locator(".kit-line-path").waitFor();
    assert(await original.evaluate(button => button === document.querySelector("#show")), "hydration replaced a button");
    await field("Currency").click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    assert.equal((await form()).currency, "lodz");
    await field("City").fill("lodz");
    await page.getByRole("option", { name: "Łódź" }).click();
    assert.equal((await form()).city, "lodz");
    await page.keyboard.press("Escape");
    await field("Day").click();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    assert.equal((await form()).day, "2026-05-05");
    await page.locator("#show").click();
    await page.locator("#nested").click();
    await page.keyboard.press("Escape");
    await page.locator(".kit-popover-panel").waitFor({ state: "detached" });
    assert.equal(await active(), "nested");
    await page.keyboard.press("Escape");
    await page.locator("dialog").waitFor({ state: "detached" });
    assert.equal(await active(), "show");
    await field("Options").click();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await page.locator(".kit-toast").waitFor();
    await page.getByRole("tab", { name: "First" }).press("ArrowRight");
    assert.equal(await page.getByRole("tab", { name: "Last" }).getAttribute("aria-selected"), "true");
    await field("Compose").fill(" test ");
    await field("Compose").press("Enter");
    assert.equal(await page.locator("output").textContent(), "test");
    const line = page.locator(".kit-line-path");
    assert((await line.getAttribute("d")).length < 30000);
    await field("Price").press("ArrowLeft");
    assert.equal(await page.locator(".kit-tip strong").textContent(), "299994");
    const list = page.locator(".kit-window");
    await list.evaluate(node => { node.scrollTop = node.scrollHeight; });
    await list.getByText("99999", { exact: true }).waitFor();
    assert(await list.locator("li").count() <= 24);
    const results = await page.evaluate(full => window.bench(full), process.argv.includes("--bench"));
    assert.deepEqual(errors, []);
    if (process.argv.includes("--bench")) console.log(mode, "1000 rows, React DOM flush, ms", results);
    console.log(mode, "ok");
    await page.close();
  }
} finally { await browser.close(); }
