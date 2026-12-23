import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, extname, sep } from "node:path";
import { chromium, devices } from "playwright";
const root = fileURLToPath(new URL("./dist/", import.meta.url));
const mime = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
};
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://localhost").pathname;
    const name = resolve(
      root,
      "." + pathname + (pathname.endsWith("/") ? "index.html" : ""),
    );
    if (!name.startsWith(root + (!root.endsWith(sep) ? sep : "")))
      throw Error();
    const data = await readFile(name);
    res
      .writeHead(200, {
        "content-type": mime[extname(name)] || "application/octet-stream",
        "cache-control": pathname.includes("/assets/")
          ? "public,max-age=3600"
          : "no-store",
      })
      .end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  headless: true,
  args: ["--disable-dev-shm-usage"],
});
const observations = [],
  blocks = Number(process.env.BLOCKS || 4);
const twoFrames = (pg) =>
  pg.evaluate(
    () =>
      new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r())),
      ),
  );
try {
  for (const profile of ["desktop", "phone"])
    for (let i = 0; i < blocks; i++) {
      const order = i % 2 ? ["solid", "react"] : ["react", "solid"];
      for (const arm of order) {
        const ctx = await browser.newContext(
          profile === "desktop"
            ? { viewport: { width: 1440, height: 900 } }
            : { ...devices["Pixel 7"], defaultBrowserType: undefined },
        );
        const pg = await ctx.newPage(),
          errors = [];
        pg.on("pageerror", (e) => errors.push(String(e)));
        await pg.addInitScript(() => {
          const obs = new MutationObserver(() => {
            if (!document.querySelector("tbody tr:last-child")) return;
            obs.disconnect();
            requestAnimationFrame(() =>
              requestAnimationFrame(() => performance.mark("rows-ready")),
            );
          });
          obs.observe(document, { subtree: true, childList: true });
        });
        const cdp = await ctx.newCDPSession(pg);
        await cdp.send("Performance.enable");
        const cpu = async () =>
          Object.fromEntries(
            (await cdp.send("Performance.getMetrics")).metrics.map((x) => [
              x.name,
              x.value,
            ]),
          );
        for (const cache of ["cold", "warm"]) {
          await pg.goto(base + "/" + arm + "/");
          await pg.waitForFunction(
            () => performance.getEntriesByName("rows-ready").length > 0,
          );
          const ready = await pg.evaluate(
              () => performance.getEntriesByName("rows-ready")[0].startTime,
            ),
            count = pg.locator("tbody tr");
          assert.equal(await count.count(), 240);
          const documentNodes = await pg.locator("*").count();
          assert.ok(
            await pg.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            "page overflows",
          );
          await pg.locator("tr[data-id='1'] button").focus();
          const first = await pg
            .locator("tr[data-id='1'] td")
            .nth(1)
            .textContent();
          const before = await cpu();
          const intervals = await pg.evaluate(async () => {
            const btn = [...document.querySelectorAll("button")].find(
                (b) => b.textContent === "Update values",
              ),
              times = [];
            await new Promise((resolve) =>
              requestAnimationFrame((initial) => {
                let previous = initial,
                  n = 0;
                function frame(t) {
                  if (n > 0) times.push(t - previous);
                  previous = t;
                  if (n++ === 32) {
                    resolve();
                    return;
                  }
                  btn.click();
                  requestAnimationFrame(frame);
                }
                frame(initial);
              }),
            );
            return times;
          });
          const after = await cpu();
          assert.equal(
            Number(await pg.locator("tr[data-id='1'] td").nth(1).textContent()),
            Number(first) + 32,
          );
          assert.equal(
            await pg.evaluate(
              () => document.activeElement?.closest("tr")?.dataset.id,
            ),
            "1",
            "lost keyboard focus during live updates",
          );
          const sort = pg.getByRole("button", { name: "Sort by units" });
          await sort.click();
          const numbers = await pg
            .locator("tbody tr td:nth-child(2)")
            .allTextContents();
          assert.ok(numbers.every((n, i) => i === 0 || +numbers[i - 1] >= +n));
          await pg.getByRole("button", { name: "Switch view" }).click();
          await pg.getByRole("heading", { name: "Operations queue" }).waitFor();
          assert.equal(await count.count(), 180);
          const input = pg.getByRole("searchbox", { name: "Filter accounts" });
          await input.fill("L");
          assert.equal(await input.getAttribute("aria-invalid"), "true");
          assert.deepEqual(
            await input.evaluate((e) =>
              e
                .getAttribute("aria-describedby")
                .split(" ")
                .map((id) => document.getElementById(id)?.textContent),
            ),
            [
              "Try a city name.",
              "Enter at least two characters for a narrower match.",
            ],
          );
          await input.fill("Lisbon");
          assert.notEqual(await input.getAttribute("aria-invalid"), "true");
          assert.deepEqual(
            await input.evaluate((e) =>
              e
                .getAttribute("aria-describedby")
                .split(" ")
                .map((id) => document.getElementById(id)?.textContent),
            ),
            ["Try a city name."],
          );
          await pg.waitForFunction(
            () =>
              document.querySelector("output")?.textContent === "40 accounts",
          );
          assert.equal(await count.count(), 40);
          await input.fill("ZZZ");
          assert.equal(await count.count(), 0);
          await input.fill("Lisbon");
          const launcher = count.first().getByRole("button");
          await launcher.focus();
          await pg.keyboard.press("Enter");
          const dialog = pg.getByRole("dialog", { name: "Account details" });
          await dialog.waitFor();
          assert.ok((await dialog.innerText()).includes("Lisbon"));
          await pg.keyboard.press("Escape");
          await dialog.waitFor({ state: "hidden" });
          await pg.waitForFunction(() =>
            document.activeElement
              ?.getAttribute("aria-label")
              ?.startsWith("Inspect Lisbon"),
          );
          const panel = pg.locator(".metrics .panel").first(),
            r0 = await panel.evaluate((e) => getComputedStyle(e).borderRadius);
          await pg.getByRole("button", { name: "Change skin" }).click();
          await twoFrames(pg);
          const r1 = await panel.evaluate(
            (e) => getComputedStyle(e).borderRadius,
          );
          assert.notEqual(r0, r1);
          assert.deepEqual(errors, []);
          console.log(profile, i + 1, arm, cache);
          observations.push({
            profile,
            block: i + 1,
            arm,
            cache,
            firstRowsTwoFramesMs: ready,
            documentNodes,
            framesMs: intervals,
            taskMs: (after.TaskDuration - before.TaskDuration) * 1000,
            scriptMs: (after.ScriptDuration - before.ScriptDuration) * 1000,
            layoutMs: (after.LayoutDuration - before.LayoutDuration) * 1000,
            styleMs:
              (after.RecalcStyleDuration - before.RecalcStyleDuration) * 1000,
            panelRadii: [r0, r1],
          });
        }
        await ctx.close();
      }
    }
  const result = {
    chromium: browser.version(),
    fixture:
      "240 rows, 32 animation-frame updates, 40 changed records per update; software Chromium; mobile emulation",
    blocks,
    observations,
  };
  await mkdir("results", { recursive: true });
  await writeFile("results/dashboard.json", JSON.stringify(result));
  console.log(
    observations.length + " validated runs on Chromium " + result.chromium,
  );
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
