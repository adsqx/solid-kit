import { readFile } from "node:fs/promises";
const result = JSON.parse(await readFile(process.argv[2] || "results/table-layout-profile.json", "utf8"));
function q(values, k = 0.5) {
  const x = [...values].sort((a,b) => a - b);
  const a = (x.length - 1) * k, i = Math.floor(a);
  return x[i] + (x[Math.ceil(a)] - x[i]) * (a - i);
}
const fmt = value => value.toFixed(1);
function p95(row) { return q(row.framesMs, 0.95); }
const columns = [p95, x=>x.taskMs, x=>x.scriptMs, x=>x.layoutMs, x=>x.styleMs, x=>x.layouts];
console.log("profile | arm | p95 frame ms | main task ms | script ms | layout ms | recalc style ms | layouts");
for (const profile of new Set(result.samples.map(x=>x.profile))) {
  const samples = result.samples.filter(x=>x.profile===profile);
  for (const arm of ["solid-auto","solid-fixed","svelte-auto","svelte-fixed"]) {
    const rows = samples.filter(x=>x.arm===arm);
    if (!rows.length) continue;
    console.log([profile, arm, ...columns.map(get=>fmt(q(rows.map(get))))].join(" | "));
  }
  for (const framework of ["solid","svelte"]) {
    const before = samples.filter(x=>x.arm===framework+"-auto");
    const after = samples.filter(x=>x.arm===framework+"-fixed");
    const diffs = columns.map(get=>before.map(row=>get(after.find(y=>y.block===row.block))-get(row)));
    console.log("paired", profile, framework,
      diffs.map(ds=>fmt(q(ds))+" ("+ds.filter(x=>x<0).length+"/"+ds.length+" wins)").join(" | "));
  }
}
console.log("trace | block | arm | marker ms | Layout | UpdateLayoutTree | PrePaint | Paint | Layerize | raster slices | raster total duration");
for (const t of result.traces) console.log([t.profile,t.block,t.arm+(t.suppressTablePaint?" (paint ablation)":""),fmt(t.markerSpanMs),
  ...Object.values(t.main).map(x=>fmt(x.wallSliceSumMs)),
  t.compositorAndRasterAllProcesses.RasterTask.count,
  fmt(t.compositorAndRasterAllProcesses.RasterTask.wallSliceSumMs)].join(" | "));
