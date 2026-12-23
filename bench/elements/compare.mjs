#!/usr/bin/env node
// NDJSON in, change against a saved file out. Ends with 1 when something got slower or bigger than the limit allows.
import { createReadStream, existsSync } from "node:fs";
import { apart, flags, input, markdown, parse, short, tell } from "./lib/ndjson.mjs";

const usage = "node run.mjs | node compare.mjs base.ndjson [--limit 1.25] [--arm kit] [--all]   worse: over the limit and outside the noise of both; --all also shows what did not change";
const ask = flags({ limit: 1.25, arm: [], all: false }, usage), [file] = ask.rest;
if (!file || !existsSync(file)) { tell(file ? `There is no ${file}` : usage); process.exit(2); }
const key = line => [line.element, line.arm, line.profile, line.metric].join("|");
const [{ lines }, saved] = await Promise.all([input(), parse(createReadStream(file), file)]);
const before = new Map(saved.filter(line => !line.error).map(line => [key(line), line]));

const rows = lines.filter(line => !ask.arm.length || ask.arm.includes(line.arm)).flatMap(now => {
  const base = before.get(key(now));
  if (!base) return [];
  if (base.count !== now.count) { tell(`skipped ${key(now)}: ${base.count} instances then, ${now.count} now`); return []; }
  const times = base.value ? now.value / base.value : now.value ? Infinity : 1, sure = apart(now, base);
  return [{ now, base, times, verdict: sure && times > ask.limit ? "WORSE" : sure && times < 1 / ask.limit ? "better" : "" }];
}).sort((a, b) => b.times - a.times);
if (!rows.length) { tell(`Nothing on stdin is also in ${file}.`); process.exit(2); }

const worse = rows.filter(row => row.verdict === "WORSE").length, shown = ask.all ? rows : rows.filter(row => row.verdict);
if (shown.length) console.log(markdown(["element", "arm", "profile", "metric", "before", "now", "times", ""], shown.map(({ now, base, times, verdict }) =>
  [now.element, now.arm, now.profile ?? "", now.metric, short(base.value) + " " + base.unit, short(now.value) + " " + now.unit, times.toFixed(2) + "×", verdict])) + "\n");
console.log(`${rows.length} compared, ${worse} worse, ${rows.filter(row => row.verdict === "better").length} better (limit ${ask.limit}×)`);
if (worse) process.exitCode = 1;
