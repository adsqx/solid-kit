#!/usr/bin/env node
// Measures elements one by one and prints one JSON line for each element, arm, profile and metric.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { arms, catalog } from "./lib/catalog.mjs";
import { here, load } from "./lib/deps.mjs";
import { pages } from "./lib/build.mjs";
import { flags, say, spread, tell } from "./lib/ndjson.mjs";

const usage = `node run.mjs [--only Row,Badge] [--arm ${arms.join(",")}] [--profile desktop,phone] [--count 500] [--runs 15] [--warmup 2] [--list]
  prints NDJSON; --count is the number of instances (each element has its own default)`;
const ask = flags({ only: [], arm: [], profile: ["desktop", "phone"], count: 0, runs: 15, warmup: 2, list: false }, usage);
const chosen = await catalog(ask.only, ask.arm);
if (ask.list) { for (const { element, arms, about } of chosen) say({ element, arms, count: about.count ?? 500 }); process.exit(0); }

if (ask.runs < 1) { tell("--runs needs at least 1"); process.exit(2); }

const { chromium, devices } = await load("playwright").then(module => module.default ?? module);
const profiles = {
  desktop: { context: { viewport: { width: 1440, height: 900 } }, slower: 1 },
  phone: { context: { ...devices["Pixel 7"], defaultBrowserType: undefined }, slower: 4 },
};
const strange = ask.profile.filter(name => !profiles[name]);
if (strange.length) { tell(`Unknown profile: ${strange.join(", ")}`); process.exit(2); }

const units = { mount: "ms", script: "ms", layout: "ms", update: "ms", open: "ms", close: "ms", unmount: "ms", nodes: "nodes", heap: "B" };
const fail = (where, error) => { process.exitCode = 1; say({ ...where, error: String(error.message ?? error).split("\n")[0].replace(/^page\.evaluate: (Error: )?/, "").slice(0, 400) }); };

const built = new Map();
for (const page of await pages(chosen.flatMap(({ element, arms }) => arms.map(arm => ({ kind: "run", arm, elements: [element] }))))) built.set(page.arm + "/" + page.elements[0], page);

// Isolated pages get a clock of 5 µs instead of 100 µs.
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const server = createServer(async (request, response) => {
  const path = normalize(decodeURI(new URL(request.url, "http://localhost").pathname));
  try { response.writeHead(200, { "content-type": types[extname(path)], "cross-origin-opener-policy": "same-origin", "cross-origin-embedder-policy": "require-corp" }).end(await readFile(join(here, ".out/run", path))); }
  catch { response.writeHead(path === "/favicon.ico" ? 204 : 404).end(); }
});
await new Promise(ready => server.listen(0, "127.0.0.1", ready));
const site = `http://127.0.0.1:${server.address().port}/`;
const local = "/opt/pw-browsers/chromium";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? (existsSync(local) ? local : undefined),
  args: ["--js-flags=--expose-gc", "--disable-gpu-vsync", "--disable-frame-rate-limit", "--disable-dev-shm-usage"],
});

async function open(element, arm, profile) {
  const made = built.get(arm + "/" + element);
  if (made.error) throw Error(made.error);
  const { context: like, slower } = profiles[profile], context = await browser.newContext(like), page = await context.newPage(), tools = await context.newCDPSession(page);
  const troubles = [];
  page.on("pageerror", error => troubles.push(error));
  await page.goto(`${site}${arm}/${element}/index.html`);
  if (!await page.evaluate(() => Boolean(globalThis.bench))) throw troubles[0] ?? Error("the page did not start");
  if (slower > 1) await tools.send("Emulation.setCPUThrottlingRate", { rate: slower });
  const about = await page.evaluate(() => ({ note: bench.note, usual: bench.usual, isolated: crossOriginIsolated }));
  if (!about.isolated) tell("the page is not isolated: its clock is coarse");
  return { arm, page, context, tools, troubles, samples: [], count: ask.count || about.usual, note: about.note };
}
/** After the timed runs: what a mount keeps in memory, and the style and layout it costs by the browser's own count. That
 * count has the frame after the mount in it, where content-visibility lays out what is in view. */
async function weigh({ page, tools, count }, times = 5) {
  await tools.send("Performance.enable", { timeDomain: "timeTicks" });
  const used = async () => { for (let pass = 0; pass < 2; pass++) await tools.send("HeapProfiler.collectGarbage"); return (await tools.send("Runtime.getHeapUsage")).usedSize; };
  const spent = async () => (await tools.send("Performance.getMetrics")).metrics.reduce((sum, { name, value }) => name === "LayoutDuration" || name === "RecalcStyleDuration" ? sum + value * 1000 : sum, 0);
  const heap = [], layout = [];
  for (let time = 0; time < times; time++) {
    await page.evaluate(count => bench.prepare(count), count);
    const before = await used(), start = await spent();
    await page.evaluate(() => bench.hold());
    layout.push(await spent() - start);
    heap.push((await used() - before) / count);
    await page.evaluate(() => bench.drop());
  }
  return { heap, layout };
}

try {
  for (const { element, arms } of chosen) for (const profile of ask.profile) {
    const began = performance.now();
    let field = [];
    for (const arm of arms) try { field.push(await open(element, arm, profile)); } catch (error) { fail({ element, arm, profile }, error); }
    const tryOut = async (one, work) => {
      try { await work(); if (one.troubles.length) throw one.troubles[0]; return true; }
      catch (error) { fail({ element, arm: one.arm, profile }, error); await one.context.close().catch(() => {}); field = field.filter(other => other !== one); }
    };
    for (let turn = 0; turn < ask.warmup + ask.runs; turn++) {
      // Every run starts with another arm, and every second round goes backwards: nobody always comes after the same neighbour.
      const from = turn % (field.length || 1), order = [...field.slice(from), ...field.slice(0, from)];
      if (Math.floor(turn / field.length) % 2) order.reverse();
      for (const one of order) await tryOut(one, async () => {
        const sample = await one.page.evaluate(given => bench.sample(given), { count: one.count, turn });
        if (turn >= ask.warmup) one.samples.push(sample);
      });
    }
    for (const one of [...field]) await tryOut(one, async () => { one.weight = await weigh(one); });
    for (const { arm, samples, weight, count, note, context } of field.sort((a, b) => arms.indexOf(a.arm) - arms.indexOf(b.arm))) {
      for (const [metric, unit] of Object.entries(units)) {
        const values = weight[metric] ?? samples.map(sample => sample[metric]).filter(value => value !== undefined);
        if (values.length) say({ element, arm, profile, metric, unit, ...spread(values), runs: values.length, count, ...note && { note } });
      }
      await context.close();
    }
    tell(`${element} ${profile} ${((performance.now() - began) / 1000).toFixed(1)} s`);
  }
} finally {
  await browser.close();
  server.close();
}
