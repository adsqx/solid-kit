import { readFile } from "node:fs/promises";
const r = JSON.parse(await readFile(process.argv[2] || "results/dashboard.json"));
function q(a, k) {
  a = [...a].sort((a, b) => a - b);
  const f = (a.length - 1) * k,
    i = Math.floor(f);
  return a[i] + (a[Math.ceil(f)] - a[i]) * (f - i);
}
console.log(
  "profile | arm | cold/warm first rows (ms) | live CPU cold/warm (ms) | p95 frame warm (ms) | live JS warm (ms) | layout warm (ms) | DOM",
);
for (const profile of new Set(r.observations.map(x => x.profile)))
  for (const arm of new Set(r.observations.map(x => x.arm))) {
    const rows = r.observations.filter(
        (x) => x.profile === profile && x.arm === arm,
      ),
      metric = (cache, key) =>
        q(
          rows
            .filter((x) => x.cache === cache)
            .map((x) => (key === "p95" ? q(x.framesMs, 0.95) : x[key])),
          0.5,
        ).toFixed(1);
    console.log(
      [
        profile,
        arm,
        ["cold", "warm"]
          .map((c) => metric(c, "firstRowsTwoFramesMs"))
          .join("/"),
        ["cold", "warm"].map((c) => metric(c, "taskMs")).join("/"),
        metric("warm", "p95"),
        metric("warm", "scriptMs"),
        metric("warm", "layoutMs"),
        rows[0].documentNodes,
      ].join(" | "),
    );
  }
