import { createRequire } from 'node:module';
import { strict as assert } from 'node:assert';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
const require=createRequire(resolve(here,'upstream/package.json'));
const {chromium,devices}=require('playwright');
const frameworks=['solid','angular','react'];
const deployed={'solid':'solidkit','angular':'angularkit','react':'reactkit'};
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webp':'image/webp'};
const live=process.argv.includes('--live');
const sampleOnly=process.argv.includes('--sample');
const targets=Object.fromEntries(frameworks.map(f=>[f,resolve(process.env.KIT_CATALOG_ROOT||resolve(here,'dist-catalog'),f+'-kit')]));
const fromAssets = (pathname) => pathname.endsWith('/') ? pathname+'index.html' : pathname;
const pathsFor=async dir=>(await readdir(dir,{recursive:true})).filter(x=>x.endsWith('/index.html')).map(x=>'/'+x.slice(0,-10)).sort();
const all=await pathsFor(targets.solid);
assert.ok(all.length>=10,'Catalog is expected to contain separate component URLs');
for(const f of frameworks) assert.deepEqual(await pathsFor(targets[f]),all,`Route set differs for ${f}`);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium', args:['--no-sandbox']});
const sample=all.filter(p=>/\/(kit-button|card|dialog|tabs|table|combobox|line-chart|text-field|ranked-table|carousel|sidebar|attachment|bubble|scroll-area|split|chat-log)\/$/.test(p));
assert.ok(sample.length>=5,'Expected core component documentation pages');
const previews=process.env.CATALOG_PREVIEW_SELECTOR||'[data-preview]';
const selector=process.env.CATALOG_READY_SELECTOR||previews+'[data-ready=true]';
const datasets=new Map();
const snapshots = process.env.KIT_CATALOG_SCREENSHOTS;
if(snapshots) await mkdir(snapshots,{recursive:true});
try{
 await Promise.all(frameworks.map(async f=>{
  const origin=live?'https://'+deployed[f]+'.adsq.work':'https://'+f+'-kit.fixture.invalid';
  const base=targets[f];
  const desktop=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const mobile=await browser.newContext({...devices['Pixel 7'],reducedMotion:'reduce'});
  const setup=async ctx=>{
   if(!live) await ctx.route('**/*',async r=>{
    const u=new URL(r.request().url());
    const p=resolve(base,'.'+fromAssets(u.pathname));
    if(u.origin!==origin||!p.startsWith(base+sep)||!mime[extname(p)])return r.fulfill({status:404});
    const body=await readFile(p).catch(()=>null);
    if(body)await r.fulfill({body,contentType:mime[extname(p)]}); else await r.fulfill({status:404});
   });
   const page=await ctx.newPage(), errors=[];
   page.on('pageerror', e=>errors.push(e.message));
   page.on('console', m=> {if(m.type()==='error')errors.push(m.text());});
   return {page,errors};
  };
  const measure=async(ctx,paths,label)=>{
   const {page,errors}=await setup(ctx);
   for(const p of paths){
    const res=await page.goto(origin+p,{waitUntil:'load',timeout:12000});
    assert.equal(res.status(),200,`${f} ${p}`);
    const main=page.getByRole('main');
    if(snapshots && (p==='/' || p==='/components/card/'))await page.screenshot({path:resolve(snapshots,['full',label,p==='/'?'index':'card',f].join('-')+'.png'),animations:'disabled'});
    const heading=await main.getByRole('heading',{level:1}).first().innerText();
    assert.ok(heading.trim(),p+' missing headline');
    if(p!=='/' && await page.locator(previews).count()){await page.locator(selector).first().waitFor({state:'attached',timeout:6000});const code=await page.locator('[data-usage-code]').first().textContent();assert.ok(code?.trim(),f+' '+p+' has no usage');} else if(p.startsWith('/components/') && p!=='/components/'){throw Error(f+' '+p+' missing preview');}
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),f+' '+p+' overflows');
    if(p!=='/' && sample.includes(p)){
     const ready=page.locator(selector).first();
     await ready.waitFor({state:'attached',timeout:6000});
     const preview=page.locator(previews).first();
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     if(p.includes('/line-chart/'))await preview.locator('svg .kit-line-path').first().waitFor({state:'attached',timeout:3000});
     const desc=await preview.evaluate(e=>{
      const r=e.getBoundingClientRect();
      const s=getComputedStyle(e);
      return {text:e.innerText, width:Math.round(r.width), height:Math.round(r.height),color:s.color,background:s.backgroundColor,radius:s.borderRadius};
     });
     datasets.set([label,p,f].join(' '),{heading,...desc});
     if(snapshots)await preview.screenshot({path:resolve(snapshots,[label,p.split('/').filter(Boolean).at(-1),f].join('-')+'.png'),animations:'disabled'});
    }
    assert.deepEqual(errors,[],`${f} ${p}`);
   }
   const byName = name => all.find(p=>p.endsWith('/'+name+'/'));
   const route = async name => {
    const p = byName(name); assert.ok(p,f+' missing '+name); await page.goto(origin+p,{waitUntil:'load',timeout:12000});
    const preview=page.locator(selector).first();await preview.waitFor({state:'attached'});
    return preview;
   };
   const tabs=await route('tabs');
   const activity=tabs.getByRole('tab',{name:'Activity',exact:true});await activity.click();
   // Zoneless Angular renders in a later task than the click.
   await tabs.getByRole('tab',{name:'Activity',exact:true,selected:true}).waitFor({timeout:3000}).catch(()=>assert.fail(f+' tabs failed'));
   const dialog=await route('dialog');
   await dialog.getByRole('button',{name:'Open preview',exact:true}).click();
   await page.getByRole('dialog',{name:'Workspace',exact:true}).waitFor();
   await page.keyboard.press('Escape');
   await page.getByRole('dialog',{name:'Workspace',exact:true}).waitFor({state:'hidden'});
   const last=await route('kit-button');
   await last.getByRole('button',{name:'Save changes',exact:true}).focus();
   assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),'Save changes',f+' keyboard focus failed');
   const theme=page.locator('[data-theme-toggle]').first();
   if(await theme.isVisible()){
    const themeValue=()=>page.evaluate(()=>document.documentElement.dataset.theme);
    const before=await themeValue();await theme.click();const after=await themeValue();
    if(before!==undefined){assert.notEqual(before,after,f+' theme toggle failed');await page.reload();assert.equal(await themeValue(),after,f+' theme persistence failed');}
   }
   assert.deepEqual(errors,[],f+' interactions');
   await ctx.close();
   console.log(f,label,paths.length,'HTTP + browser checks passed');
  };
  await measure(desktop,['/',...(sampleOnly?sample:all)],'desktop');
  await measure(mobile,['/',...sample],'mobile');
 }));
 for(const kind of ['desktop','mobile'])for(const p of sample) {
  const values=frameworks.map(f=>datasets.get([kind,p,f].join(' ')));
  assert.equal(new Set(values.map(v=>v.heading)).size,1,`${kind} ${p}: headings mismatch`);
  if(!values.every(v=>v.width===values[0].width&&v.color===values[0].color&&v.background===values[0].background))
   throw new Error(`${kind} ${p}: preview style discrepancy ${JSON.stringify(values)}`);
  if(new Set(values.map(v=>v.height)).size>1||new Set(values.map(v=>v.text)).size>1)
   console.log('Review fixture differences:',kind,p,JSON.stringify(values));
 }
} finally { await browser.close(); }
