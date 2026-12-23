#!/usr/bin/env node
// NDJSON in, bottlenecks out: how many times slower each kit element is than the same markup in plain Solid, and where the kit loses.
import { apart, flags, group, input, markdown, short } from "./lib/ndjson.mjs";

const ask = flags({ metric: [], top: 20, all: false }, "node run.mjs | node rank.mjs [--metric mount,update,open] [--top 20] [--all]   --all also shows differences that are within the noise");
const { lines } = await input();
const cells = [...group(lines.filter(line => !ask.metric.length || ask.metric.includes(line.metric)), line => [line.element, line.profile, line.metric].join("|")).values()];
const pairs = pick => cells.flatMap(cell => { const kit = cell.find(line => line.arm === "kit"), other = kit && pick(cell); return other && other.value > 0 ? [{ kit, other, times: kit.value / other.value }] : []; })
  .filter(({ kit, other, times }) => times > 1 && (ask.all || apart(kit, other))).sort((a, b) => b.times - a.times);
const show = (found, titles, row) => {
  console.log(found.length ? markdown(titles, found.slice(0, ask.top).map(row)) : "Nothing" + (ask.all ? "." : " outside the noise."));
  if (found.length > ask.top) console.log(`… and ${found.length - ask.top} more (--top ${found.length})`);
};
const value = line => short(line.value) + " " + line.unit, where = ({ kit }) => [kit.element, kit.profile ?? "", kit.metric];

if (cells.some(cell => cell.some(line => line.arm === "html" && line.unit === "ms"))) {
  console.log("## Kit against the same markup in plain Solid\n");
  show(pairs(cell => cell.find(line => line.arm === "html" && line.unit === "ms")), ["element", "profile", "metric", "times", "kit", "plain", "extra per instance"],
    pair => [...where(pair), pair.times.toFixed(2) + "×", value(pair.kit), value(pair.other), ["open", "close"].includes(pair.kit.metric) ? "" : short((pair.kit.value - pair.other.value) / pair.kit.count * 1000) + " µs"]);
  console.log("");
}
console.log("## Where another library is ahead of the kit\n");
show(pairs(cell => cell.filter(line => line.arm !== "kit" && line.arm !== "html").sort((a, b) => a.value - b.value)[0]), ["element", "profile", "metric", "times", "kit", "best", "who"],
  pair => [...where(pair), pair.times.toFixed(2) + "×", value(pair.kit), value(pair.other), pair.other.arm]);
