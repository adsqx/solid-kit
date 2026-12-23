import { readFile } from "node:fs/promises";
const result=JSON.parse(await readFile(process.argv[2]||"results/rank-replay.json","utf8"));
function q(values,p=0.5) {
  const x=[...values].sort((a,b)=>a-b),f=(x.length-1)*p,i=Math.floor(f);
  return x[i]+(x[Math.ceil(f)]-x[i])*(f-i);
}
const fmt=x=>x.toFixed(1), keys=["taskMs","scriptMs","layoutMs","styleMs"];
console.log("profile | arm | p95 frame ms | main-task ms | script ms | layout ms | recalc style ms");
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
