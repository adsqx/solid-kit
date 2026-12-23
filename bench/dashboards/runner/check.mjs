import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";

const server = await preview({configFile:false, preview:{host:"127.0.0.1",port:4314}});
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  for (const arm of ["solid","solid-for","svelte","react","solidui"]) {
    await page.selectOption("#arm", arm);
    await page.click("#run");
    await page.waitForSelector("#run:enabled", {timeout:30000});
    const message = await page.locator("#status").innerText();
    assert.match(message, /Verified/, arm);
    const cells = await page.locator("tbody tr").first().locator("td").allTextContents();
    console.log(cells.join(" | "));
    assert.equal(cells[3],"0");
    if (arm === "solid") assert.equal(cells[1],"1280");
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
