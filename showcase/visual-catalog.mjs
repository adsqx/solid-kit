/** Rasterize the actual native preview in the actual docs shell. Freeze animation on all three.
 * Each route is loaded independently, so the shell, tokens and native renderer all participate.
 * Does not claim identity of open overlays, keyboard or all responsive states. */
import {createRequire} from 'node:module'; import {createServer} from 'node:http';import {readFile,mkdir,writeFile} from 'node:fs/promises';import {resolve,dirname,extname,sep} from 'node:path';import {fileURLToPath} from 'node:url';import {components} from './src/catalog.mjs';
const here=dirname(fileURLToPath(import.meta.url)),req=createRequire(resolve(here,'upstream/package.json'));const {chromium}=req('playwright');
const save=process.env.KIT_CATALOG_SCREENSHOTS;if(!save)throw Error('Set KIT_CATALOG_SCREENSHOTS to an output directory outside of dist.');
await mkdir(save,{recursive:true});const list=process.env.KIT_COMPONENTS?components.filter(c=>process.env.KIT_COMPONENTS.split(',').includes(c.name)):components;const sizes=(process.env.KIT_WIDTHS||'1280').split(',').map(Number);
const active=process.env.KIT_STATE==='active';const steps={
  ChatInput:async(p,s)=>{const box=s.getByRole('textbox');await box.fill('Atlas note');await box.press('Enter');const status=s.getByRole('status');await status.waitFor({state:'visible'});if((await status.innerText()).trim()!=='Local message: Atlas note'||await box.inputValue()!=='')throw Error('ChatInput post-send feedback mismatch');await box.blur();return s},
  Tabs:async(p,s)=>{await s.getByRole('tab',{name:'Activity',exact:true}).click();return s},
  Dialog:async(p,s)=>{await s.getByRole('button',{name:'Open preview',exact:true}).click();return p.getByRole('dialog',{name:'Workspace',exact:true})},
  ActionMenu:async(p,s)=>{await s.getByRole('button',{name:'Actions',exact:true}).click();return p.getByRole('menu').last()},
  Select:async(p,s)=>{await s.getByRole('combobox').click();return p.getByRole('listbox').last()},
  Combobox:async(p,s)=>{await s.getByRole('combobox').click();return p.getByRole('listbox').last()},
  Checkbox:async(p,s)=>{await s.getByText('Email updates',{exact:true}).click();return s},
  Switch:async(p,s)=>{await s.getByText('Email updates',{exact:true}).click();return s}
};
const report={};const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.txt':'text/plain'};const theme=process.env.KIT_THEME||'dark';
try{await Promise.all(['solid','react','angular'].map(async framework=>{const base=resolve(here,process.env.CATALOG_OUT||'dist-catalog',framework+'-kit'); const server=createServer(async(q,r)=>{const u=new URL(q.url,'http://127.0.0.1'),path=resolve(base,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));if(!path.startsWith(base+sep))return r.writeHead(400).end();try{r.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'}).end(await readFile(path))}catch{r.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
try{for(const width of sizes){const cx=await b.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});await cx.addInitScript(t=>localStorage.setItem('kit-docs-theme',t),theme);const p=await cx.newPage();const metrics=[];const errors=[];p.on('pageerror',e=>errors.push(e.message));
for(const [i,c] of list.entries()){if(active&&!steps[c.name])continue;const response=await p.goto(origin+'/components/'+c.slug+'/',{waitUntil:'domcontentloaded'});if(response.status()!==200)throw Error('Bad route '+c.slug);
const stage=p.locator('[data-preview][data-ready=true]');await stage.waitFor({state:'attached',timeout:8000});await p.addStyleTag({content:'*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}'});await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
const subject=active?await steps[c.name](p,stage):stage;await subject.waitFor({state:"visible",timeout:3500});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const region=await subject.evaluate(e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height,text:e.innerText.trim().replace(/\s+/g,' '),children:e.childElementCount}});if(region.height===0)throw Error('Zero-height specimen '+framework+'/'+c.name);await subject.screenshot({path:resolve(save,width+'-'+c.name+'-'+framework+'.png'),animations:'disabled',timeout:5000});metrics.push({name:c.name,...region});if((i+1)%30===0)console.log(framework,width,i+1+'/'+list.length)}
if(errors.length)throw Error(JSON.stringify(errors));report[framework+'-'+width]=metrics;await writeFile(resolve(save,framework+'-'+width+'.json'),JSON.stringify(metrics,null,2));await cx.close();console.log(framework,width,'complete')}}
finally{await new Promise(r=>server.close(r))}}))}
finally{await b.close()}
