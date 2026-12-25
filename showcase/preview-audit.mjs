import { createRequire } from 'node:module';
import { readFile,mkdir } from 'node:fs/promises';
const require=createRequire(new URL('./upstream/package.json',import.meta.url));
const {chromium}=require('playwright');
const origin='https://kit-test.invalid';
const args=process.argv.slice(2);
const variants=args.length?args:['solid','react','angular'];
const result={};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
const img=process.env.KIT_CATALOG_SCREENSHOTS;
if(img)await mkdir(img,{recursive:true});
const script=`import * as p from '/previews.js'; window.kit=p; window.update=async(name)=>{ if(window.previous)await window.previous(); const box=document.querySelector('.probe');box.replaceChildren();window.previous=await p.mountPreview(box,name);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const child=box.querySelector('[data-frame], [data-demo-icon]')||box.firstElementChild||box;const text=box.innerText.trim().replace(/\\s+/g,' ');const root=child.getBoundingClientRect();return {text, rect:[root.width,root.height].map(Math.round), mount:box.childElementCount};};`;
const html=`<!doctype html><meta charset=utf-8><title>Catalog fixture</title><link rel=icon href="data:,"><link rel=stylesheet href="/previews.css"><style>body{margin:0;padding:16px;background:#17171e;color:#f5f5f7}.probe{width:min(100%,32rem);margin-inline:auto}.probe [data-frame=row]{display:flex;align-items:center;justify-content:center;gap:12px}.probe [data-frame=stack],.probe [data-frame=wide]{display:grid;width:100%;gap:12px}.probe [data-demo-icon]{display:grid;place-items:center;font-size:24px}</style><main><div class=probe></div></main><script type=module src="/entry.js"></script>`;
try{
for(const f of variants){
 const base=new URL('./dist-catalog/'+f+'-kit/assets/',import.meta.url);
 const page=await browser.newPage({viewport:{width:720,height:800},reducedMotion:'reduce'}), errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.route('**/*',async r=>{
  const p=new URL(r.request().url()).pathname;
  if(p==='/')return r.fulfill({contentType:'text/html',body:html});
  if(p==='/entry.js')return r.fulfill({contentType:'application/javascript',body:script});
  if(p==='/previews.js'||p==='/previews.css')return r.fulfill({contentType:p.endsWith('css')?'text/css':'application/javascript',body:await readFile(new URL(p.slice(1),base))});
  return r.fulfill({status:404});
 });
 await page.goto(origin+'/');await page.waitForFunction(()=>window.kit);
 const names=(await import('./src/catalog.mjs')).components.map(x=>x.name);
 const fixture={};for(const name of names){
  try{
   fixture[name]=await page.evaluate(name=>window.update(name),name);
   if(img&&/^(KitButton|Card|Dialog|Tabs|Table|Combobox|TextField|LineChart|RankedTable)$/.test(name))
    await page.locator('.probe').screenshot({path:img+'/fixture-'+name+'-'+f+'.png',animations:'disabled'});
  }catch(e){fixture[name]={error:e.message.split('\n')[0]};}
 }
 result[f]={fixture,errors};await page.close();
}
for(const f of variants){const {fixture,errors}=result[f];console.log(f,Object.keys(fixture).length+' names',JSON.stringify(errors),Object.entries(fixture).filter(([,v])=>v.error||!v.mount));}
for(const n of Object.keys(result[variants[0]].fixture)){
 const base=result[variants[0]].fixture[n];
 const diff=variants.slice(1).map(v=>[v,result[v].fixture[n]]).filter(([,x])=>!x||x.text!==base.text||x.rect?.join()!==base.rect?.join());
 if(diff.length)console.log(n,JSON.stringify(base),JSON.stringify(diff));
}
}finally{await browser.close();}
