// One JSON object on each line: the only thing the programs say to each other.
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";

// `| head` closes the pipe early. That is not an error.
process.stdout.on("error", error => { if (error.code === "EPIPE") process.exit(0); throw error; });

export const say = line => { process.stdout.write(JSON.stringify(line) + "\n"); };
export const tell = text => { process.stderr.write(text + "\n"); };

/** `--only Row,Badge --runs 5`. The defaults say which flags there are and what type they have. */
export function flags(defaults, usage) {
  const options = Object.fromEntries(Object.entries({ ...defaults, help: false }).map(([name, value]) => [name, { type: typeof value === "boolean" ? "boolean" : "string" }]));
  let given;
  try { given = parseArgs({ options, allowPositionals: true }); }
  catch (error) { tell(error.message + "\n" + usage); process.exit(2); }
  if (given.values.help) { tell(usage); process.exit(0); }
  const values = { ...defaults };
  for (const [name, text] of Object.entries(given.values)) {
    const kind = defaults[name];
    values[name] = typeof kind === "number" ? Number(text) : Array.isArray(kind) ? text.split(",").map(item => item.trim()).filter(Boolean) : text;
    if (Number.isNaN(values[name])) { tell(`--${name} needs a number`); process.exit(2); }
  }
  return { ...values, rest: given.positionals };
}

export async function parse(stream, from) {
  const lines = [];
  let at = 0;
  for await (const text of createInterface({ input: stream, crlfDelay: Infinity })) {
    at++;
    if (!text.trim()) continue;
    try { lines.push(JSON.parse(text)); }
    catch { tell(`${from}, line ${at} is not JSON: ${text.slice(0, 80)}`); process.exit(2); }
  }
  return lines;
}

/** Everything on stdin, the failed measurements apart. A shell reports only the last program of a pipe, so nothing on
 * stdin and a failure upstream both make this one fail too. */
export async function input() {
  if (process.stdin.isTTY) { tell("Nothing is piped in. Example: node run.mjs --only Row | node table.mjs"); process.exit(2); }
  const lines = await parse(process.stdin, "stdin");
  if (!lines.length) { tell("Nothing came through the pipe."); process.exit(1); }
  const failed = lines.filter(line => line.error);
  for (const line of failed) { tell(`failed: ${line.element} ${line.arm} ${line.profile ?? ""} ${line.error}`); process.exitCode = 1; }
  return { lines: lines.filter(line => !line.error), failed };
}

export const group = (lines, by) => { const all = new Map(); for (const line of lines) { const key = by(line); all.has(key) ? all.get(key).push(line) : all.set(key, [line]); } return all; };

export function markdown(head, rows) {
  const all = [head, ...rows].map(row => row.map(String)), wide = head.map((_, at) => Math.max(3, ...all.map(row => row[at].length)));
  const line = row => "| " + row.map((cell, at) => at ? cell.padStart(wide[at]) : cell.padEnd(wide[at])).join(" | ") + " |";
  return [line(all[0]), "|" + wide.map((size, at) => at ? "-".repeat(size + 1) + ":" : "-".repeat(size + 2)).join("|") + "|", ...all.slice(1).map(line)].join("\n");
}

/** Three figures that matter, whatever the size. */
export const short = value => value === 0 ? "0" : Math.abs(value) >= 100 ? Math.round(value).toLocaleString("en-US") : Math.abs(value) >= 10 ? value.toFixed(1) : value.toFixed(2);

export function spread(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const at = part => { const place = (sorted.length - 1) * part, low = Math.floor(place); return sorted[low] + (sorted[Math.ceil(place)] - sorted[low]) * (place - low); };
  const round = value => Number(value.toPrecision(5));
  return { value: round(at(.5)), p25: round(at(.25)), p75: round(at(.75)) };
}
/** Are two measurements further apart than their own noise? True when their middle halves do not touch. Sizes have no noise. */
export const apart = (a, b) => (a.p25 ?? a.value) > (b.p75 ?? b.value) || (b.p25 ?? b.value) > (a.p75 ?? a.value);
