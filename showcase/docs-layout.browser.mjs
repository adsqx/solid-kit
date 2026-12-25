import {createRequire} from 'node:module'; import {createServer} from 'node:http'; import {readFile,mkdir} from 'node:fs/promises';import {resolve,extname,sep} from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
const here=fileURLToPath(new URL('.',import.meta.url));const req=createRequire(resolve(here,'upstream/package.json'));const {chromium}=req('playwright');const {components,frameworks}=await import('./src/catalog.mjs');const {skinIds}=await import('./src/skin-picker.mjs');const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.txt':'text/plain'};
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
try{for(const f of ['solid','angular','react']){const dir=resolve(here,'dist-catalog/'+f+'-kit'),srv=createServer(async(q,r)=>{const u=new URL(q.url,'http://127.0.0.1');const name=resolve(dir,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));if(!name.startsWith(dir+sep)){r.writeHead(400).end();return}try{const bytes=await readFile(name);r.writeHead(200,{'Content-Type':types[extname(name)]||'application/octet-stream'}).end(bytes)}catch{r.writeHead(404).end()}});await new Promise(r=>srv.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+srv.address().port;
try{for(const width of [1440,390,320]){const p=await b.newPage({viewport:{width,height:width===1440?960:860}}),err=[],native=[];p.on('pageerror',e=>err.push(e.message));p.on('request',req=>{if(/\/assets\/previews\.(?:js|css)\?/.test(req.url()))native.push(req.url())});const base=p.locator('#main');
await p.goto(origin);
assert.equal(await p.locator('h1').count(),1);
assert.equal(await base.locator('a[data-component]').count(),0,'catalog grid must not be on landing');
assert.equal(await p.locator('#component-menu').count(),0);
assert.deepEqual(native,[],'landing must not request the native previews until asked');
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'home overflow '+f+width);
const terminal=p.getByRole('button',{name:'Dark',exact:true}),light=p.getByRole('button',{name:'Light',exact:true});
assert.equal(await terminal.getAttribute('aria-pressed'),'true');
assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
await light.click();
assert.equal(await light.getAttribute('aria-pressed'),'true');
await p.reload();
assert.equal(await p.locator('html').getAttribute('data-theme'),'light');
assert.equal(await light.getAttribute('aria-pressed'),'true');
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'light landing overflow '+f+width);
if(process.env.KIT_CATALOG_SCREENSHOTS&&f==='solid'){await mkdir(process.env.KIT_CATALOG_SCREENSHOTS,{recursive:true});await p.screenshot({path:resolve(process.env.KIT_CATALOG_SCREENSHOTS,'home-light-'+width+'.png')})}
await terminal.click();
assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
if(process.env.KIT_CATALOG_SCREENSHOTS&&f==='solid')await p.screenshot({path:resolve(process.env.KIT_CATALOG_SCREENSHOTS,'home-terminal-'+width+'.png')});
assert.deepEqual(native,[]);
const skin=p.getByRole('combobox',{name:'Component style'});
assert.equal(await skin.inputValue(),'default');assert.equal(await p.locator('html').getAttribute('data-skin'),null);
const palettes=[];
const wears=look=>p.waitForFunction(look=>(document.documentElement.dataset.skin||'default')===look,look), sheets=()=>p.locator('link[data-skin-sheet]').evaluateAll(all=>all.map(link=>link.dataset.skinSheet));
assert.deepEqual(await sheets(),[],'the kit without a skin fetches none');
for(const look of skinIds.slice(1)){
 await skin.selectOption(look);await wears(look);await light.click();
 assert.equal(await p.locator('html').getAttribute('data-skin'),look);
 assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(n=>n.getBoundingClientRect().right>innerWidth+1).map(n=>n.tagName+'.'+n.className)),[],'light skin overflow '+look+f+width);
 const lightPaper=await p.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor);
 await terminal.click();const darkPaper=await p.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor);
 assert.notEqual(darkPaper,lightPaper,look+' respects appearance');palettes.push(darkPaper);
}
assert.equal(new Set(palettes).size,skinIds.length-1,'each opt-in skin has a different palette');
await skin.selectOption('vintage-cinema');await wears('vintage-cinema');
await p.reload();assert.equal(await skin.inputValue(),'vintage-cinema');assert.deepEqual(await sheets(),['vintage-cinema'],'a page fetches the one skin it wears');
assert.ok(await p.locator('h1').evaluate(el=>getComputedStyle(el).fontFamily.toLowerCase().includes('shrikhand')));
assert.deepEqual(native,[],'selecting/restoring a skin should not load the native runtime');
if(process.env.KIT_CATALOG_SCREENSHOTS&&f==='solid')await p.screenshot({path:resolve(process.env.KIT_CATALOG_SCREENSHOTS,'home-vintage-'+width+'.png')});
assert.ok((await p.locator('.frameworks a').first().getAttribute('href')).includes('skin=vintage-cinema'));
if(width!==320){
 const quick=p.locator('[data-landing-demo]');
 await quick.locator('summary').click();
 await quick.locator('[data-preview][data-ready=true]').waitFor();
 await quick.locator('.kit-line-path').waitFor();
 assert.equal(native.filter(u=>u.includes('previews.js')).length,1);
 await quick.locator('summary').click();await quick.locator('summary').click();
 assert.equal(native.filter(u=>u.includes('previews.js')).length,1);
}
await p.goto(origin+'/components/kit-button/');
await p.locator('[data-preview][data-ready=true]').waitFor();
const sample=p.locator('[data-preview] .kit-button').first();
assert.equal(await skin.inputValue(),'vintage-cinema');
assert.equal(await sample.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'999px');
const nodes=await sample.elementHandle();
await skin.selectOption('soft');await wears('soft');
assert.equal(await sample.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'22.4px');
assert.equal(await nodes.evaluate(el=>el.isConnected),true,'changing skin must not remount the native button');
await p.goto(origin+'/?skin=terminal&theme=light');assert.equal(await skin.inputValue(),'terminal');
await skin.selectOption('default');await wears('default');await terminal.click();await p.reload();
assert.equal(await skin.inputValue(),'default');assert.equal(await p.locator('html').getAttribute('data-skin'),null);
await p.getByRole('navigation',{name:'Site',exact:true}).getByRole('link',{name:'Components',exact:true}).click();
await p.waitForURL('**/components/');
assert.equal(await base.locator('a[data-component]').count(),components.length);
assert.equal(await p.locator('#component-menu [data-component]').count(),components.length);
assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'catalog overflow '+f+width);
for(const [other,info] of Object.entries(frameworks))if(other!==f){
 assert.equal(await p.getByRole('navigation',{name:'Framework'}).getByRole('link',{name:info.title,exact:true}).getAttribute('href'),'https://'+info.host+'/components/');
}
if(width<801)await p.getByRole('button',{name:'Browse components'}).click();const input=p.getByRole('searchbox',{name:'Search components'});await input.fill('rankedtable');assert.equal(await p.locator('#component-menu [data-component]:visible').count(),1);await input.press('Enter');await p.waitForURL('**/components/ranked-table/');await p.locator('[data-preview][data-ready=true]').waitFor();await p.reload();assert.equal(await base.locator('h1').innerText(),'Ranked Table');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'rank overflow '+f+width);
await p.goto(origin+'/components/card/');await p.locator('[data-preview][data-ready=true]').waitFor();assert.ok((await p.locator('[data-preview]').innerText()).includes('Design review'));assert.ok((await p.locator('[data-usage-code]').innerText()).includes('Card'));if(process.env.KIT_CATALOG_SCREENSHOTS&&f==='solid'){await p.screenshot({path:resolve(process.env.KIT_CATALOG_SCREENSHOTS,'doc-'+width+'.png')})}await p.locator('[data-theme-toggle]').click();await p.reload();assert.equal(await p.locator('html').getAttribute('data-theme'),'light');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'doc overflow '+f+width);await p.goto(origin+'/components/kbd/');await p.locator('[data-preview][data-ready=true]').waitFor();assert.match(await p.locator('[data-preview] kbd').innerText(),/⌘ K/);assert.ok((await p.locator('[data-usage-code]').innerText()).includes('"'+frameworks[f].entry+'"'));assert.deepEqual(err,[]);await p.close();console.log(f,width,'landing, Dark/Light, Components index, '+components.length+' links and native deep links pass')}
const raw=(await readFile(resolve(dir,'components/kit-button/index.html'),'utf8'));assert.match(raw,/<meta name="description"/);assert.match(raw,/>API reference</);assert.match(raw,/Save changes/,'needs usable static code in initial HTML for '+f);for(const c of components){const txt=await readFile(resolve(dir,'components',c.slug,'index.html'),'utf8');assert.ok(txt.includes('data-usage-code')&&!txt.includes('// Enable JavaScript to load the native example.'),f+' '+c.slug+' missing static sample');assert.ok(txt.includes('<link rel="canonical"'),'canonical')}console.log(f,'static descriptions, real snippets, canonical URLs: '+components.length)
}finally{await new Promise(r=>srv.close(r))}}
}finally{await b.close()}
