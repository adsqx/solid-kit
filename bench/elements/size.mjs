#!/usr/bin/env node
// How much a page weighs when it uses one element and nothing else. Prints one JSON line for each element, arm and metric.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { arms, catalog } from "./lib/catalog.mjs";
import { pages } from "./lib/build.mjs";
import { flags, say } from "./lib/ndjson.mjs";

const ask = flags({ only: [], arm: [] }, `node size.mjs [--only Row,Badge] [--arm ${arms.join(",")}]   prints NDJSON, bytes after min + gzip
  js, css, total: the whole page; over: total without the bare page (framework and base stylesheet)`);
const chosen = await catalog(ask.only, ask.arm), libraries = arms.filter(arm => arm !== "html");
const used = arms.filter(arm => chosen.some(item => item.arms.includes(arm)));
const jobs = used.map(arm => ({ kind: "size", arm, elements: [], name: "bare" }));
for (const { element, arms } of chosen) for (const arm of arms) jobs.push({ kind: "size", arm, elements: [element] });
// Together: only what every library has, or the one with fewer elements would look light.
if (!ask.only.length) {
  const common = (await catalog([], [])).filter(item => libraries.every(arm => item.arms.includes(arm))).map(item => item.element);
  for (const arm of used) jobs.push({ kind: "size", arm, elements: common, name: "together" });
}

const bare = new Map(), weigh = async file => gzipSync(await readFile(file).catch(() => ""), { level: 9 }).length;
for (const { arm, elements, name, folder, error } of await pages(jobs)) {
  const element = name === "bare" ? "(bare page)" : name === "together" ? "(everything together)" : elements[0];
  if (error) { process.exitCode = 1; say({ element, arm, error: error.split("\n")[0] }); continue; }
  const js = await weigh(join(folder, "page.js")), css = await weigh(join(folder, "page.css")), total = js + css;
  if (name === "bare") bare.set(arm, total);
  for (const [metric, value] of Object.entries({ js, css, total, over: total - bare.get(arm) })) {
    if (metric === "over" && (name === "bare" || !bare.has(arm))) continue;
    say({ element, arm, metric, unit: "B", value, ...name === "together" && { note: `${elements.length} elements that every library has` } });
  }
}
