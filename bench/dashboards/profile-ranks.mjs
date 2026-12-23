import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { cpus } from "node:os";
import { extname, resolve, sep } from "node:path";
import { chromium, devices } from "playwright";
import { list, rankStep, seed, tick } from "./shared/data.js";

const dist = resolve("dist");
const mime = {".html":"text/html",".css":"text/css",".js":"text/javascript"};
const app = createServer(async (req,res) => {
  try {
    const input = new URL(req.url,"http://127.0.0.1").pathname;
    const target = resolve(dist,"."+input+(input.endsWith("/")?"index.html":""));
    if (!target.startsWith(dist+sep)) throw Error("not a build file");
    const buffer = await readFile(target);
    res.writeHead(200, {
      "content-type":mime[extname(target)] ?? "application/octet-stream",
      "cache-control": input.includes("/assets/") ? "public,max-age=3600" : "no-store",
    }).end(buffer);
  } catch { res.writeHead(404).end(); }
});
await new Promise(r=>app.listen(0,"127.0.0.1",r));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--disable-dev-shm-usage"]});
const profiles = (process.env.PROFILES || "desktop,phone").split(",");
const arms = (process.env.ARMS || "baseline,solid,react,svelte,solidui").split(",");
const blocks = Number(process.env.BLOCKS ?? 10), ids=(process.env.FOCUS_IDS || "85,169,191,138").split(",").map(Number);
const diagnostics = [], samples = [], count = 32;
let records = seed;
function expectedState(rows) {
  return list(rows,"","analytics",true).map(row=>[row.id,row.value]);
}
const walks = [expectedState(records)];
for (let i=0;i<count;i++) {
  records = tick(records,rankStep(i));
  walks.push(expectedState(records));
}
const changedRanks = walks.slice(1).map((rows,i)=>rows.reduce((n,r,j)=>n+(r[0]!==walks[i][j][0]),0));
assert.ok(changedRanks.every(n=>n>0));

// An independent quadratic LCS oracle, outside the timer. Existing nodes that
// stay put form a common subsequence of both key orders.
const minimumMoves = walks.slice(1).map((next, i) => {
  const lengths = new Int32Array(next.length + 1);
  for (const [id] of walks[i]) {
    let diagonal = 0;
    for (let j = 1; j <= next.length; j++) {
      const above = lengths[j];
      lengths[j] = id === next[j - 1][0] ? diagonal + 1 : Math.max(above, lengths[j - 1]);
      diagonal = above;
    }
  }
  return next.length - lengths.at(-1);
});
const minimum = minimumMoves.reduce((a,b) => a+b, 0);

const base = "http://127.0.0.1:"+app.address().port;
function settings(profile) {
  return profile==="desktop" ? {viewport:{width:1440,height:900}} : devices["Pixel 7"];
}
async function withPage(profile,arm,id,run) {
  const ctx=await browser.newContext(settings(profile));
  try {
    const pg=await ctx.newPage(), errors=[];
    pg.on("pageerror", e=>errors.push(e.message));
    const safe = process.env.FOCUS_POLICY ? "&focus="+encodeURIComponent(process.env.FOCUS_POLICY) : "";
    const [page, ablation] = arm.split("+");
    await pg.goto(base+"/"+page+"/?replay=rank"+safe);
    await pg.locator("tbody tr").first().waitFor();
    await pg.reload();
    const css = {"no-mask":".kit-table {mask-image:none !important; animation:none !important;}",
      "no-container":".kit-table {container-type:normal !important;}",
      "no-animation":".kit-table {animation:none !important;}"};
    if(ablation) {
      assert.ok(css[ablation], "unknown CSS ablation: "+ablation);
      await pg.addStyleTag({content:css[ablation]});
    }
    await pg.getByRole("button",{name:"Sort by units"}).click();
    assert.equal(await pg.getByRole("button",{name:"Sort by units"}).getAttribute("aria-pressed"),"true");
    const item = pg.locator("tr[data-id='"+id+"'] button");
    await item.focus();
    await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.deepEqual(await rows(pg),walks[0]);
    assert.equal(await highlight(pg),id);
    const surface = await pg.locator("tbody").evaluate(body=>{
      const table=body.closest("table"), host=table.parentElement;
      const style=getComputedStyle(host);
      return {tableWidth:table.getBoundingClientRect().width, rowHeight:body.rows[0].getBoundingClientRect().height,
        clientWidth:host.clientWidth,scrollWidth:host.scrollWidth,
        mask:style.maskImage, animation:style.animationName, container:style.containerType};
    });
    await run({pg,ctx,item,surface});
    assert.deepEqual(errors,[]);
  } finally { await ctx.close(); }
}
const rows = pg=>pg.locator("tbody").evaluate(el=>[...el.rows].map(tr=>[Number(tr.dataset.id),Number(tr.cells[1].textContent)]));
const highlight = pg=>pg.evaluate(()=>Number(document.activeElement?.closest("tr[data-id]")?.dataset.id)||null);
function clickAndFrame(pg) {
  return pg.evaluate(async () => {
    const update=[...document.querySelectorAll("button")].find(b=>b.textContent==="Update values");
    update.click();
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  });
}
async function diagnostic(profile,arm,id) {
  await withPage(profile,arm,id,async ({pg,item})=>{
    const focusLossOnTicks=[];
    const handle=await item.elementHandle();
    await item.evaluate(el => {
      window.rankBlur = 0;
      el.addEventListener("blur",()=>{window.rankBlur++;});
      window.rankDomMoves = 0;
      window.rankObserver = new MutationObserver(records=>{
        for(const m of records) window.rankDomMoves += [...m.addedNodes].filter(node=>node.nodeName==="TR").length;
      });
      window.rankObserver.observe(el.closest("tbody"),{childList:true});
    });
    for(let i=1;i<=count;i++) {
      await clickAndFrame(pg);
      assert.deepEqual(await rows(pg),walks[i],"rank or value mismatch during tick "+i);
      assert.equal(await item.evaluate((now,old)=>now===old,handle),true,"row control was replaced");
      const focus = await highlight(pg);
      if(focus!==id){
        focusLossOnTicks.push(i);
        await item.focus();
      }
    }
    const {nativeBlurEvents,rankDomMoves}=await pg.evaluate(()=>{
      window.rankObserver.disconnect();
      return {nativeBlurEvents:window.rankBlur,rankDomMoves:window.rankDomMoves};
    });
    if(process.env.REQUIRE_FOCUS==="1") {
      await pg.keyboard.press("Enter");
      const modal = pg.getByRole("dialog",{name:"Account details"});
      await modal.waitFor();
      assert.ok((await modal.innerText()).includes(seed[id-1].name));
      await pg.keyboard.press("Escape");
      await modal.waitFor({state:"hidden"});
      await pg.waitForFunction(id=>Number(document.activeElement?.closest("tr")?.dataset.id)===id,id);
    }
    await pg.getByRole("searchbox",{name:"Filter accounts"}).focus();
    await clickAndFrame(pg);
    assert.deepEqual(await rows(pg),walks[1]);
    assert.equal(await pg.evaluate(()=>document.activeElement?.type),"search","live tick stole focus from another control");
    if (arm === "solid") {
      assert.equal(rankDomMoves, minimum, "rank replay moved more rows than necessary");
      if (await pg.evaluate(() => typeof Element.prototype.moveBefore === "function")) {
        assert.equal(nativeBlurEvents, 0, "atomic moves should preserve the active control");
      }
    }
    diagnostics.push({profile,arm,id,focusLossOnTicks,nativeBlurEvents,rankDomMoves});
    if(process.env.REQUIRE_FOCUS==="1") assert.deepEqual(focusLossOnTicks,[],"keyboard focus lost during value sort");
    console.log("diagnostic",profile,arm,id,"lost",focusLossOnTicks.length);
  });
}
async function timed(profile,arm,block,id) {
  await withPage(profile,arm,id,async ({pg,ctx,surface})=>{
    const cdp=await ctx.newCDPSession(pg);
    await cdp.send("Performance.enable");
    const perf=async()=>Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
    const before=await perf();
    const replay=await pg.evaluate(async (n)=>{
      const update=[...document.querySelectorAll("button")].find(b=>b.textContent==="Update values");
      const intervals=[];
      await new Promise(resolve=>requestAnimationFrame((initial)=>{
        let i=0,previous=initial;
        function frame(time) {
          if(i>0) intervals.push(time-previous);
          if(i++===n){resolve();return}
          previous=time;
          update.click();
          requestAnimationFrame(frame);
        }
        frame(initial);
      }));
      return intervals;
    },count);
    const after=await perf();
    const finalFocus = await highlight(pg);
    assert.deepEqual(await rows(pg),walks.at(-1));
    if(process.env.REQUIRE_FOCUS==="1") assert.equal(finalFocus,id);
    samples.push({
      profile,arm,block,id,surface,framesMs:replay,finalFocus,
      threadMs: Number.isFinite(after.ThreadTime) ? (after.ThreadTime-before.ThreadTime)*1000 : null,
      taskMs:(after.TaskDuration-before.TaskDuration)*1000,
      scriptMs:(after.ScriptDuration-before.ScriptDuration)*1000,
      layoutMs:(after.LayoutDuration-before.LayoutDuration)*1000,
      styleMs:(after.RecalcStyleDuration-before.RecalcStyleDuration)*1000
    });
    console.log("timed",profile,block,arm,"focus",finalFocus);
  });
}

try {
  if(process.env.SKIP_DIAGNOSTICS!=="1")
    for(const profile of profiles) for(const arm of arms) for(const id of ids) await diagnostic(profile,arm,id);
  for(const profile of profiles) for(let i=0;i<blocks;i++) {
    const k=i%arms.length;
    const order=[...arms.slice(k),...arms.slice(0,k)];
    if(Math.floor(i/arms.length)%2) order.reverse();
    for(const arm of order) await timed(profile,arm,i+1,ids[0]);
  }
  await writeFile(process.env.RESULT || "results/rank-replay.json",JSON.stringify({
    chromium:browser.version(), cpu:cpus()[0]?.model, ticks:count, changedRanks, minimumMoves,
    focusPolicy:process.env.FOCUS_POLICY || "default", diagnostics,samples
  }));
} finally {
  await browser.close();
  await new Promise(r=>app.close(r));
}
