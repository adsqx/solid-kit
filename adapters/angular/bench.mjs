import assert from "node:assert/strict";
import {createServer} from "node:http";
import {execFileSync} from "node:child_process";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {gzipSync} from "node:zlib";
import {transformAsync} from "@babel/core";
import linker from "@angular/compiler-cli/linker/babel";
import {build} from "esbuild";
import {chromium} from "playwright";

const root=fileURLToPath(new URL("../../",import.meta.url));
execFileSync(process.execPath,["node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js","-p","adapters/angular/tsconfig.bench.json"],{cwd:root,stdio:"inherit"});
const entry="dist/angular-bench/adapters/angular/";
const base={absWorkingDir:root,write:false,bundle:true,minify:true,format:"esm",define:{ngDevMode:"false",ngJitMode:"false",ngI18nClosureMode:"false"}};
const bundle=await build({...base,entryPoints:[entry+"bench.js"],plugins:[{
  name:"angular-linker",setup(ctx) {
    ctx.onLoad({filter:/@angular\/.*\.mjs$/}, async ({path})=>{
      const source=await readFile(path,"utf8");
      if(!source.includes("ɵɵngDeclare")) return;
      const result=await transformAsync(source,{filename:path,plugins:[linker],configFile:false,babelrc:false,compact:true});
      return {contents:result.code};
    });
  }
}]});
const js=bundle.outputFiles[0].contents;
const css=(await build({...base,stdin:{contents:'@import "./src/tokens.css";@import "./adapters/angular/styles.css";',loader:"css",resolveDir:root}})).outputFiles[0].contents;
const html=`<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Angular · Solid Kit benchmark</title><link rel="stylesheet" href="/styles.css"><style>
body{background:var(--page,#15151a);color:var(--ink);font:16px system-ui;margin:1rem}
kit-bench{display:grid;gap:1rem;max-width:60rem;margin:auto;grid-template-columns:minmax(0,1fr)}
pre{white-space:pre-wrap} .kit-dialog{color:var(--ink)}
</style><kit-bench></kit-bench><script type="module" src="/bench.js"></script></html>`;
const server=createServer((req,res)=>{
  const [type,data]=req.url==="/bench.js" ? ["text/javascript",js] : req.url==="/styles.css" ? ["text/css",css] : ["text/html",html];
  res.writeHead(200,{"content-type":type+";charset=utf-8"});res.end(data);
});
await new Promise(resolve=>server.listen(Number(process.env.BENCH_PORT??0),"127.0.0.1",resolve));
const url="http://127.0.0.1:"+server.address().port;
console.log(url,{fixtureJsGzip:gzipSync(js).length,stylesGzip:gzipSync(css).length});
if (!process.env.BENCH_PORT) {
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
    for (const width of [1280,390]) {
      const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
      const errors=[];
      page.setDefaultTimeout(8000);
      page.on("pageerror",e=>{errors.push(e.message);console.error(e);});
      page.on("console",m=>{if(m.type()==="error") {errors.push(m.text());console.error(m.text());}});
      await page.goto(url);
      const $=s=>page.locator(s);
      await $(".kit-line-path").waitFor();
      assert.equal(await $(".kit-meter").getAttribute("aria-valuenow"),"100");
      assert.equal(await $(".kit-ring-arc").count(),2);
      assert.equal(await $(".kit-data-sort svg path").count(),1);
      // Click programmatically to keep the keyboard focus on a row while replacing it.
      const checkbox=await $(".kit-data tbody input").first().elementHandle();
      await checkbox.focus();
      await $("#run").evaluate(button=>button.click());
      assert.equal(await checkbox.evaluate(node=>node.isConnected && node===document.activeElement),true);
      await checkbox.dispose();
      await page.waitForFunction(()=>document.querySelector("#result").textContent.startsWith("{"));
      const timings=JSON.parse(await $("#result").innerText());
      console.log(browser.version(),width,timings);
      assert.ok(timings.listMounted>0 && timings.listMounted<=24);
      assert.ok(timings.tableMounted>0 && timings.tableMounted<=24);
      await $("kit-line-chart").press("ArrowLeft");
      await $(".kit-line-cross").waitFor({state:"attached"});
      await $(".kit-data-sort").click();
      await $("th[aria-sort=ascending]").waitFor();
      assert.equal(await $(".kit-data tbody tr:not(.kit-table-gap) td:last-child").first().innerText(),"1");
      await $("thead input").click(); await $("thead input:checked").waitFor();
      await $(".kit-data tbody tr[aria-selected=true]").first().waitFor();
      await $("kit-virtual-list").evaluate(el=>el.scrollTop=el.scrollHeight);
      await page.getByText("9999 · Market 9999").waitFor();
      await $("[role=tab]").first().press("ArrowRight");
      await page.getByRole("tab",{name:"Two",selected:true}).waitFor();
      await $("#launch").click();
      await $("dialog[open]").waitFor();
      await $("kit-popover button").click();
      await $(".kit-popover-panel:popover-open").waitFor();
      await page.keyboard.press("Escape");
      await $(".kit-popover-panel:popover-open").waitFor({state:"detached"});
      assert.equal(await $("dialog[open]").count(),1);
      await page.keyboard.press("Escape");
      await $("#launch:focus").waitFor();
      await $("kit-checkbox input").click(); await $("kit-checkbox input:checked").waitFor();
      await $("kit-select [role=combobox]").press("ArrowDown");
      await $("kit-select [role=combobox]").press("ArrowDown");
      await $("kit-select [role=combobox]").press("Enter");
      await page.waitForFunction(()=>document.querySelector("#state").textContent.startsWith("PLN"));
      await $("kit-combobox input").fill("eur");
      await $("kit-combobox [role=option]").click();
      await $("kit-code-field input").fill("1z2@345");
      await $("kit-chat-input textarea").fill("  hello  ");
      await $("kit-chat-input textarea").press("Shift+Enter");
      assert.ok(!(await $("#state").innerText()).includes("hello"));
      await $("kit-chat-input textarea").press("Enter");
      await page.waitForFunction(()=>document.querySelector("#state").textContent==="EUR|1234|hello|true");
      assert.equal(await $("kit-text-field input").getAttribute("aria-invalid"),"true");
      await $("kit-action-menu .kit-menu-trigger").click();
      await $("kit-action-menu [role=menuitem]:focus").waitFor();
      await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
      await page.getByText("Undo",{exact:true}).last().waitFor();
      await $("kit-toast button").click(); await $("kit-toast").waitFor({state:"detached"});
      await $('kit-calendar [data-day="2024-02-29"]').press("ArrowRight");
      await $('kit-calendar [data-day="2024-03-01"]:focus').waitFor();
      await page.keyboard.press("Enter");
      await $("kit-date-picker button").click();
      await $('kit-date-picker [data-day="2024-03-01"]:focus').waitFor();
      await page.keyboard.press("Escape");
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser?.close(); server.close(); }
}
