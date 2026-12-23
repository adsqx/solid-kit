import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { cpus } from "node:os";
import { extname, resolve, sep } from "node:path";
import { chromium, devices } from "playwright";
import { seed } from "./shared/data.js";

const dist = resolve("dist");
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const listen = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    const file = resolve(dist, "." + path + (path.endsWith("/") ? "index.html" : ""));
    if (!file.startsWith(dist + sep)) throw Error("not a build file");
    res.writeHead(200, {
      "content-type": mime[extname(file)] ?? "application/octet-stream",
      "cache-control": path.includes("/assets/") ? "public,max-age=3600" : "no-store",
    }).end(await readFile(file));
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
});
await new Promise(r => listen.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--disable-dev-shm-usage"],
});
const profiles = (process.env.PROFILES || "desktop,phone").split(",");
const arms = {
  "solid-auto": ["solid", false],
  "solid-fixed": ["solid", true],
  "svelte-auto": ["svelte", false],
  "svelte-fixed": ["svelte", true],
};
const sequences = [
  ["solid-auto", "solid-fixed", "svelte-fixed", "svelte-auto"],
  ["solid-fixed", "svelte-auto", "solid-auto", "svelte-fixed"],
  ["svelte-auto", "svelte-fixed", "solid-fixed", "solid-auto"],
  ["svelte-fixed", "solid-auto", "svelte-auto", "solid-fixed"],
];
const samples = [], traces = [];
const blocks = Number(process.env.BLOCKS ?? 8);
const total = seed.reduce((s, row) => s + row.value, 0);
const started = new Date().toISOString();
const fixedCSS = (widths) => [
  "table {table-layout:fixed; width:100%;}",
  ...widths.map((width,i)=> "thead th:nth-child("+(i+1)+"){width:"+width+"px;}"),
].join("\n");

async function replay(page, frames = 32) {
  return page.evaluate(async (n) => {
    const button = [...document.querySelectorAll("button")].find(b => b.textContent === "Update values");
    const intervals = [];
    await new Promise(resolve => requestAnimationFrame((initial) => {
      performance.mark("ledger-profile-start");
      let previous = initial;
      let i = 0;
      function frame(t) {
        if (i > 0) intervals.push(t - previous);
        if (i++ === n) {
          performance.mark("ledger-profile-end");
          resolve();
          return;
        }
        previous = t;
        button.click();
        requestAnimationFrame(frame);
      }
      frame(initial);
    }));
    return intervals;
  }, frames);
}
function profileOptions(profile) {
  return profile === "desktop" ? { viewport: { width: 1440, height: 900 } } : devices["Pixel 7"];
}
async function withPage(profile, arm, run) {
  const [framework, fixed] = arms[arm];
  const ctx = await browser.newContext(profileOptions(profile));
  try {
    const pg = await ctx.newPage(), errors = [];
    pg.on("pageerror", e => errors.push(e.message));
    const url = "http://127.0.0.1:" + listen.address().port + "/" + framework + "/";
    await pg.goto(url);
    await pg.locator("tbody tr").first().waitFor();
    await pg.reload();
    await pg.locator("tbody tr").first().waitFor();
    // Sample the automatic geometry before the timed window, then preserve it
    // when enabling fixed layout. Do not compare wider or denser tables.
    const naturalWidths = await pg.locator("thead th").evaluateAll(cells => cells.map(x => x.getBoundingClientRect().width));
    if (fixed) await pg.addStyleTag({ content: fixedCSS(naturalWidths) });
    await pg.locator("tr[data-id='1'] button").focus();
    await pg.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    ));
    const geometry = await pg.evaluate(() => {
      const table = document.querySelector("table");
      return {
        layout: getComputedStyle(table).tableLayout,
        columnPx: [...table.querySelectorAll("thead th")].map(x => +x.getBoundingClientRect().width.toFixed(1)),
        rowHeight: Math.round(table.querySelector("tbody tr").getBoundingClientRect().height),
        pageWidth: document.documentElement.scrollWidth,
        viewport: innerWidth,
      };
    });
    assert.equal(geometry.layout, fixed ? "fixed" : "auto");
    assert.ok(geometry.pageWidth <= geometry.viewport + 1);
    assert.ok(geometry.columnPx.every((width,i) => Math.abs(width - naturalWidths[i]) < 2), "changed column geometry");
    geometry.naturalWidthsPx = naturalWidths.map(width => +width.toFixed(1));
    const cdp = await ctx.newCDPSession(pg);
    await run({ pg, cdp, geometry });
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
}
async function metrics(cdp) {
  const r = await cdp.send("Performance.getMetrics");
  return Object.fromEntries(r.metrics.map(x => [x.name, x.value]));
}
function delta(a, b, name, scale = 1000) {
  return ((b[name] ?? 0) - (a[name] ?? 0)) * scale;
}
async function verify(pg) {
  const values = await pg.locator("tbody").evaluate(el => [...el.rows].map(row => [
    Number(row.dataset.id), Number(row.cells[1].textContent),
  ]));
  assert.deepEqual(values, seed.map(r => [r.id, r.value + (r.id % 6 === 1 ? 32 : 0)]));
  const summary = await pg.getByRole("region", {name:"Summary"}).innerText();
  assert.ok(summary.includes(String(total + 40 * 32)));
  assert.equal(await pg.evaluate(() => document.activeElement?.closest("tr")?.dataset.id), "1");
  await pg.keyboard.press("Enter");
  const modal = pg.getByRole("dialog", { name: "Account details" });
  await modal.waitFor();
  await pg.keyboard.press("Escape");
  await modal.waitFor({state:"hidden"});
  await pg.waitForFunction(() => document.activeElement?.closest("tr")?.dataset.id === "1");
}
async function timing(profile, arm, block) {
  await withPage(profile, arm, async ({pg,cdp,geometry}) => {
    await cdp.send("Performance.enable");
    const before = await metrics(cdp), framesMs = await replay(pg);
    const after = await metrics(cdp);
    samples.push({
      profile, arm, block, geometry, framesMs,
      taskMs: delta(before,after,"TaskDuration"),
      scriptMs: delta(before,after,"ScriptDuration"),
      layoutMs: delta(before,after,"LayoutDuration"),
      styleMs: delta(before,after,"RecalcStyleDuration"),
      layouts: delta(before,after,"LayoutCount",1),
    });
    await verify(pg);
    console.log("timing", profile, block, arm);
  });
}
function summarize(trace) {
  const slices = trace.traceEvents;
  const start = slices.find(e => e.name === "ledger-profile-start");
  const end = slices.find(e => e.name === "ledger-profile-end");
  if (!start || !end) throw Error("missing user timing bounds");
  const stamps = slices.filter(e => e.ts >= start.ts && e.ts <= end.ts);
  const threadNames = new Map(
    slices.filter(e => e.name === "thread_name").map(e => [e.pid + ":" + e.tid, e.args.name]),
  );
  const eventCounts = (events, names) => Object.fromEntries(names.map(name => {
    const found = events.filter(e => e.name === name);
    const x = found.filter(e => e.ph === "X");
    return [name, {
      count: x.length || found.filter(e=>e.ph!=="E").length,
      wallSliceSumMs: x.reduce((s, e) => s + (e.dur ?? 0), 0) / 1000,
    }];
  }));
  const main = stamps.filter(e => e.pid === start.pid && e.tid === start.tid);
  const compositor = stamps.filter(e => /Compositor|Viz|Raster|TileWorker/.test(threadNames.get(e.pid + ":" + e.tid) ?? ""));
  const compositorNames = [...new Set(compositor.filter(e=>/raster|draw|commit|tile/i.test(e.name)).map(e=>e.name))]
    .slice(0,40);
  return {
    markerSpanMs: (end.ts - start.ts) / 1000,
    rendererThread: threadNames.get(start.pid + ":" + start.tid),
    main: eventCounts(main, ["Layout", "UpdateLayoutTree", "PrePaint", "Paint", "Layerize"]),
    compositorAndRasterAllProcesses: eventCounts(compositor, ["RasterTask", "RasterizerTaskImpl::RunOnWorkerThread", "DrawFrame", "ActivateLayerTree", "CompositeLayers"]),
    compositorNames,
  };
}

// Visibility is suppressed for a diagnostic ablation only. Its layout boxes
// and accessibility tree are left intact; never use this as a user-facing
// performance fix.
async function trace(profile, arm, block, suppressTablePaint = false) {
  await withPage(profile, arm, async ({pg,cdp,geometry}) => {
    const sheet = suppressTablePaint ? await pg.addStyleTag({ content: "table {opacity:0 !important;}" }) : undefined;
    if (sheet) await pg.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const finished = new Promise(resolve => cdp.once("Tracing.tracingComplete", resolve));
    await cdp.send("Tracing.start", {
      categories: "devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.frame,blink.user_timing,cc,viz,disabled-by-default-cc.debug",
      transferMode: "ReturnAsStream",
    });
    await replay(pg);
    await cdp.send("Tracing.end");
    const { stream } = await finished;
    let payload = "";
    while (true) {
      const part = await cdp.send("IO.read", {handle:stream});
      payload += part.base64Encoded ? Buffer.from(part.data, "base64").toString("utf8") : part.data;
      if (part.eof) break;
    }
    await cdp.send("IO.close", {handle:stream});
    const result = summarize(JSON.parse(payload));
    traces.push({profile, arm, block, geometry, suppressTablePaint, ...result});
    if (sheet) await sheet.evaluate(el => el.remove());
    await verify(pg);
    console.log("trace", profile, block, arm, suppressTablePaint ? "paint ablation" : "normal");
  });
}
try {
  for (const profile of profiles) for (let b=0;b<blocks;b++)
    for (const arm of sequences[b % sequences.length]) await timing(profile, arm, b + 1);
  // CDP traces are a separate phase because tracing itself affects timing.
  const traceProfile = profiles.includes("phone") ? "phone" : profiles[0];
  const traceBlocks = Number(process.env.TRACE_BLOCKS ?? 2);
  for (let b=0;b<traceBlocks;b++)
    for (const arm of sequences[(b * 2) % sequences.length]) await trace(traceProfile, arm, b + 1);
  if (process.env.PAINT_ABLATION !== "0")
    for (const arm of ["svelte-auto", "solid-auto"]) await trace(traceProfile, arm, 1, true);
  await writeFile(process.env.RESULT || "results/table-layout-profile.json", JSON.stringify({
    started,
    chromium: browser.version(),
    cpu: cpus()[0]?.model,
    fixedCSS: "table-layout fixed, exact three startup column widths measured before the timed replay",
    samples,
    traces,
  }, null, 2));
} finally {
  await browser.close();
  await new Promise(r => listen.close(r));
}
