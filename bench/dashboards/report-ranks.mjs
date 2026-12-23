import { readFile } from "node:fs/promises";
const result=JSON.parse(await readFile(process.argv[2]||"results/rank-replay.json","utf8"));
function q(values,p=0.5) {
  const x=[...values].sort((a,b)=>a-b),f=(x.length-1)*p,i=Math.floor(f);
  return x[i]+(x[Math.ceil(f)]-x[i])*(f-i);
}
const fmt=x=>x.toFixed(1), keys=["taskMs","scriptMs","layoutMs","styleMs"];
const cpu = result.samples.length && result.samples.every(row => Number.isFinite(row.threadMs));
if (cpu) keys.push("threadMs");
console.log("profile | arm | p95 frame ms | main-task ms | script ms | layout ms | recalc style ms" + (cpu ? " | thread CPU ms" : ""));
for(const profile of new Set(result.samples.map(r=>r.profile)))
  for(const arm of new Set(result.samples.map(r=>r.arm))) {
    const rows=result.samples.filter(r=>r.profile===profile&&r.arm===arm);
    if(!rows.length)continue;
    console.log([profile,arm,q(rows.map(r=>q(r.framesMs,.95))),...keys.map(k=>q(rows.map(r=>r[k])))].map(x=>typeof x==="number"?fmt(x):x).join(" | "));
  }
console.log("profile | arm | tracked after-commit focus losses | native blur events | subtree TR insertions");
for(const profile of new Set(result.diagnostics.map(r=>r.profile)))
  for(const arm of new Set(result.diagnostics.map(r=>r.arm))) {
    const rows=result.diagnostics.filter(r=>r.profile===profile&&r.arm===arm);
    if(!rows.length)continue;
    const sum=k=>rows.every(r=>typeof r[k]==="number")?rows.reduce((n,r)=>n+r[k],0):"n/a";
    console.log([profile,arm,rows.reduce((n,r)=>n+r.focusLossOnTicks.length,0)+"/"+rows.length*result.ticks,sum("nativeBlurEvents"),sum("rankDomMoves")].join(" | "));
  }
if (result.samples.some(row => row.arm === "solid-for")) {
  console.log("profile | arm | main-task min / median / max ms | paired Kit wins | median paired advantage ms");
  for (const profile of new Set(result.samples.map(r=>r.profile))) {
    const samples = result.samples.filter(row => row.profile === profile);
    const kit = new Map(samples.filter(r=>r.arm==="solid").map(r=>[r.block,r.taskMs]));
    for (const arm of new Set(samples.map(r=>r.arm))) {
      const rows = samples.filter(row=>row.arm===arm);
      const ms = rows.map(r=>r.taskMs);
      const deltas = rows.filter(r=>kit.has(r.block)).map(r=>r.taskMs-kit.get(r.block));
      const vs = deltas.length && arm !== "solid";
      console.log([profile, arm, [Math.min(...ms), q(ms), Math.max(...ms)].map(fmt).join(" / "),
        vs ? deltas.filter(d=>d>0).length + "/" + deltas.length : "—",
        vs ? fmt(q(deltas)) : "—"].join(" | "));
    }
  }
}
