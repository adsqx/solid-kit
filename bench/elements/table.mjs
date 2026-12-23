#!/usr/bin/env node
// NDJSON in, markdown out: one table for each profile and metric, elements down, arms across.
import { arms } from "./lib/catalog.mjs";
import { apart, flags, group, input, markdown, short } from "./lib/ndjson.mjs";

const ask = flags({ metric: [] }, "node run.mjs | node table.mjs [--metric mount,update]   bold: the best library, or several when their middle halves overlap");
const { lines, failed } = await input();
const metrics = { mount: "Mount", script: "Mount, script alone", layout: "Mount, style and layout by the browser's own count", update: "Update of 10 % of the records", open: "Open one", close: "Close it", unmount: "Unmount", nodes: "DOM nodes per instance", heap: "JS heap per instance",
  js: "JavaScript, min + gzip", css: "CSS, min + gzip", total: "Whole page, min + gzip", over: "Over the bare framework, min + gzip" };
const chosen = [...lines, ...failed].filter(line => line.error || !ask.metric.length || ask.metric.includes(line.metric)), notes = new Map();
const columns = arms.filter(arm => chosen.some(line => line.arm === arm));

for (const [title, part] of group(chosen.filter(line => !line.error), line => `${metrics[line.metric] ?? line.metric} (${line.unit})${line.profile ? ", " + line.profile : ""}`)) {
  const broken = failed.filter(line => line.profile === part[0].profile), elements = [...new Set([...part, ...broken].map(line => line.element))];
  const rows = elements.map(element => {
    const mine = part.filter(line => line.element === element), rivals = mine.filter(line => line.arm !== "html").sort((a, b) => a.value - b.value);
    for (const { note, arm } of mine) if (note) notes.set(element + note, { element, note, arms: new Set([...notes.get(element + note)?.arms ?? [], arm]) });
    return [element + (mine[0]?.count ? ` ×${mine[0].count}` : ""), ...columns.map(arm => {
      const line = mine.find(line => line.arm === arm);
      if (!line) return broken.some(line => line.element === element && line.arm === arm) ? "failed" : "";
      const text = short(line.value) + (line.p25 === undefined || line.p25 === line.p75 ? "" : ` (${short(line.p25)}–${short(line.p75)})`);
      return rivals.length > 1 && rivals.includes(line) && !apart(line, rivals[0]) ? `**${text}**` : text;
    })];
  });
  console.log(`### ${title}\n\n${markdown(["", ...columns], rows)}\n`);
}
for (const { element, note, arms } of notes.values()) console.log(`- ${element}, ${[...arms].join(", ")}: ${note}.`);
