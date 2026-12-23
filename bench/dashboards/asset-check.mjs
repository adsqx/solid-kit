// Independent nested-base build; this entry is deliberately not in either timed dashboard.
import { mkdtemp, cp, readFile, mkdir, writeFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build, mergeConfig } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import solidConfig from "./vite.solid.mjs";
const here=dirname(fileURLToPath(import.meta.url)), dir=await mkdtemp(join(here,".asset-probe-"));
let browser, server;
try{
 await mkdir(join(dir,"public","marks"),{recursive:true});
 for(const symbol of ["BNB","DOGE"])await cp(join(here,"../../coins",symbol+".svg"),join(dir,"public","marks",symbol+".svg"));
 await writeFile(join(dir,"index.html"),'<html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main></main><script type="module" src="./entry.tsx"></script></body></html>');
 await writeFile(join(dir,"entry.tsx"),'import { Coin } from "@adsq/solid-kit";import {render} from "solid-js/web";render(()=><><Coin symbol="BNB" path={import.meta.env.BASE_URL+"marks/"}/><Coin symbol="DOGE" path={import.meta.env.BASE_URL+"marks/"}/></>,document.querySelector("main"));');
 await build(mergeConfig(solidConfig,{configFile:false,root:dir,base:"/sub/app/",build:{outDir:join(dir,"out")}}));
 server=createServer(async(req,res)=>{try{
 const path=new URL(req.url,"http://localhost").pathname;
 if(!path.startsWith("/sub/app/"))throw Error();
 const file=join(dir,"out",path.slice(9)||"index.html");
 if(relative(join(dir,"out"),file).startsWith(".."))throw Error();
 const data=await readFile(file);res.writeHead(200,{"content-type":file.endsWith(".js")?"text/javascript":file.endsWith(".css")?"text/css":file.endsWith(".svg")?"image/svg+xml":"text/html"}).end(data);
 }catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const pg=await browser.newPage();await pg.goto("http://127.0.0.1:"+server.address().port+"/sub/app/");
 await pg.waitForFunction(()=>document.images.length===2&&[...document.images].every(i=>i.complete&&i.naturalWidth>0));
 assert.deepEqual(await pg.locator("img").evaluateAll(nodes=>nodes.map(i=>new URL(i.src).pathname)),["/sub/app/marks/BNB.svg","/sub/app/marks/DOGE.svg"]);console.log("2/2 external coin assets decoded under /sub/app/marks/");
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true})}
