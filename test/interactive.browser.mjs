// Run from the Solid Kit checkout: node test/interactive.browser.mjs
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
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = await mkdtemp(join(tmpdir(), "solid-kit-widgets-"));
let browser, server;
try {
  await build({
    root, configFile: false, base: "./", plugins: [solid()],
    build: { outDir: dist, emptyOutDir: true, rollupOptions: { input: resolve(root, "test/interactive-fixture.html") } },
  });
  const mime = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
  server = createServer(async (req, res) => {
    try {
      const file = resolve(dist, "." + new URL(req.url, "http://localhost").pathname);
      assert.ok(relative(dist, file) && !relative(dist, file).split(sep).includes(".."));
      const content = await readFile(file);
      res.writeHead(200, { "content-type": mime[extname(file)] ?? "application/octet-stream" }).end(content);
    } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port + "/test/interactive-fixture.html";
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--disable-dev-shm-usage"], headless: true,
  });
  for (const [profile, options] of [["desktop", {viewport:{width:1440,height:900}}],["phone", devices["Pixel 7"]]]) {
    const page = await browser.newPage(options);
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(url);
    const bell = page.getByRole("button", {name:"Notifications, 1 unread"});
    await bell.focus();
    await page.keyboard.press("Enter");
    const notice = page.getByRole("dialog", {name:"Notifications"});
    await notice.waitFor();
    assert.equal(await notice.getAttribute("id"), await bell.getAttribute("aria-controls"));
    assert.equal(await notice.locator("#notice-card .notice-copy").innerText(), "Market alert\nVolume tripled");
    await page.keyboard.press("Escape");
    assert.equal(await bell.getAttribute("aria-expanded"), "false");
    assert.equal(await bell.evaluate(el => document.activeElement === el), true);
    if (profile === "phone") await bell.tap(); else await bell.click();
    await notice.getByRole("button", {name:"Clear notifications"}).click();
    assert.equal(await notice.getByText("You're caught up").isVisible(), true);
    await page.getByRole("heading", {name:"Interactive fixtures"}).click({position:{x:4,y:4}});
    await page.getByRole("button", {name:"Toggle custom class"}).press("Enter");
    assert.equal(await page.getByTestId("bell").evaluate(el=>el.classList.contains("bell-skin") && el.classList.contains("kit-button")), true);
    assert.equal(await notice.count(), 0);
    const notes = page.getByRole("textbox", {name:"Note"});
    assert.equal(await notes.evaluate(el => document.getElementById(el.getAttribute("aria-describedby"))?.textContent), "Use plain text.");
    assert.equal(await notes.getAttribute("required"), "");
    await notes.fill("Hello");
    await page.getByRole("combobox", {name:"Frequency"}).selectOption("weekly");
    await page.getByRole("button", {name:"Save preferences"}).click();
    assert.equal(await page.locator("#saved").textContent(), "Hello / weekly");
    assert.equal(await page.getByTestId("styled-wait").evaluate(el=>el.classList.contains("wait-alt")), true);
    const quoteScroller = page.getByRole("region", {name:"Quote history"});
    const quoteTable = quoteScroller.getByRole("table");
    const widthToggle = page.getByRole("button", {name:"Toggle table width"});
    assert.equal(await quoteScroller.getAttribute("data-outer-ref"),"ok");
    assert.equal(await quoteTable.getAttribute("data-inner-ref"),"ok");
    assert.equal(await quoteScroller.evaluate(el=>getComputedStyle(el).maskImage),"none");
    assert.equal(await quoteTable.getByRole("row").count(),3);
    await widthToggle.click();
    await page.waitForFunction(()=>document.querySelector('[aria-label="Quote history"]')?.hasAttribute("data-overflowing"));
    const wide = await quoteScroller.evaluate(el=>({
      overflowing:el.scrollWidth>el.clientWidth,
      masked:getComputedStyle(el).maskImage!=="none",
      supports:CSS.supports("animation-timeline: scroll()"),
    }));
    assert.equal(wide.overflowing,true);
    if(wide.supports) assert.equal(wide.masked,true);
    await quoteScroller.focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(()=>document.activeElement?.scrollLeft>0);
    assert.equal(await quoteScroller.evaluate(el=>document.activeElement===el),true);
    await widthToggle.click();
    await page.waitForFunction(()=>!document.querySelector('[aria-label="Quote history"]')?.hasAttribute("data-overflowing"));
    assert.equal(await quoteScroller.evaluate(el=>getComputedStyle(el).maskImage),"none");
    const manual = page.getByRole("tablist", { name: "Dashboard tabs" });
    const first = manual.getByRole("tab", { name: "Overview" });
    const trades = manual.getByRole("tab", { name: "Trades" });
    const field = page.getByRole("textbox", { name: "Persistent tab value", includeHidden: true });
    const isFocused = locator => locator.evaluate(el => document.activeElement === el);
    assert.equal(await first.getAttribute("aria-selected"), "true");
    assert.equal(await manual.getByRole("tab", {name:"Disabled"}).isDisabled(), true);
    assert.equal(await first.evaluate(el=>getComputedStyle(el).borderTopLeftRadius), "2px");
    await field.fill("kept");
    await first.focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await isFocused(trades), true);
    assert.equal(await trades.getAttribute("aria-selected"), "false");
    assert.equal(await first.getAttribute("tabindex"), "-1");
    assert.equal(await trades.getAttribute("tabindex"), "0");
    await page.keyboard.press("Tab");
    assert.equal(await isFocused(page.getByRole("tabpanel", {name:"Overview"})), true);
    assert.equal(await first.getAttribute("tabindex"), "0");
    await first.focus();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    assert.equal(await trades.getAttribute("aria-selected"), "true");
    assert.equal(await page.getByRole("tabpanel", {name:"Trades"}).innerText(), "Trades view");
    assert.equal(await field.isVisible(), false);
    await page.keyboard.press("Home");
    await page.keyboard.press("Space");
    assert.equal(await field.inputValue(), "kept");
    const vertical = page.getByRole("tablist", {name:"Settings tabs"});
    await vertical.getByRole("tab", {name:"First"}).focus();
    await page.keyboard.press("ArrowUp");
    assert.equal(await isFocused(vertical.getByRole("tab", {name:"First"})), true);
    await page.keyboard.press("ArrowDown");
    assert.equal(await vertical.getByRole("tab", {name:"Second"}).getAttribute("aria-selected"), "true");

    const action = page.getByRole("button", { name:"Account actions" });
    await action.focus();
    await page.keyboard.press("ArrowDown");
    const menu = page.getByRole("menu", {name:"Account actions"});
    const item = name => menu.getByRole("menuitem", {name});
    assert.equal(await isFocused(item("Research")), true);
    await page.keyboard.press("ArrowDown");
    assert.equal(await isFocused(item("Alerts")), true);
    await page.keyboard.press("a");
    assert.equal(await isFocused(item("Account")), true);
    await page.keyboard.press("Escape");
    assert.equal(await menu.count(), 0);
    assert.equal(await isFocused(action), true);
    await page.keyboard.press("ArrowUp");
    assert.equal(await isFocused(item("Account")), true);
    await page.keyboard.press("Tab");
    assert.equal(await menu.count(), 0);
    assert.equal(await isFocused(page.locator("#outside")), true);
    if (profile === "phone") {
      await action.tap();
      await item("Alerts").tap();
    } else {
      await action.click();
      await item("Alerts").click();
    }
    assert.equal(await menu.count(), 0);
    assert.match(await page.locator("#selected").innerText(), /^Alerts /);
    await action.click();
    await page.getByRole("heading", { name: "Interactive fixtures" }).click();
    assert.equal(await menu.count(), 0);

    const combo = page.getByRole("combobox", {name:"City"});
    assert.equal(await combo.evaluate(el=>getComputedStyle(el).borderTopLeftRadius), "3px");
    await combo.fill("lodz");
    assert.equal(await page.getByRole("listbox").getByRole("option").count(), 1);
    assert.equal(await page.getByRole("listbox").getByRole("option").getAttribute("aria-selected"), "false");
    await page.keyboard.press("ArrowDown");
    assert.equal(await combo.getAttribute("aria-activedescendant"), await page.getByRole("listbox").getByRole("option").getAttribute("id"));
    assert.equal(await isFocused(combo), true);
    await page.keyboard.press("Enter");
    assert.equal(await combo.inputValue(), "Łódź");
    assert.equal(await combo.getAttribute("aria-expanded"), "false");
    await combo.fill("tall");
    assert.equal(await page.getByRole("listbox").getByRole("option").getAttribute("aria-disabled"), "true");
    await page.keyboard.press("ArrowDown");
    assert.equal(await combo.getAttribute("aria-activedescendant"), null);
    await page.keyboard.press("Escape");
    assert.equal(await combo.inputValue(), "Łódź");
    await combo.fill("no matches");
    assert.equal(await page.getByRole("status").filter({hasText:"No cities found"}).innerText(), "No cities found");
    await page.keyboard.press("Tab");
    assert.equal(await combo.getAttribute("aria-expanded"), "false");
    assert.equal(await isFocused(page.locator("#tail")), true);
    await combo.fill("lon");
    if (profile === "phone") await page.getByRole("listbox").getByRole("option").tap();
    else await page.getByRole("listbox").getByRole("option").click();
    assert.equal(await combo.inputValue(), "London");
    assert.equal(await isFocused(combo), true);
    assert.equal(await combo.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),true);
    assert.deepEqual(errors, [], profile + " JS errors");
    await page.close();
    console.log("Interactive widgets: " + profile + " keyboard, touch/pointer, focus, styling and ARIA checks passed");
  }
} finally {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await rm(dist, { force: true, recursive: true });
}
