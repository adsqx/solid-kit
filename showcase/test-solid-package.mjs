import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(join(root,'package.json'));
const { version } = require(join(root,'package.json'));
const archive = resolve(process.argv[2] ?? join(root,'dist/catalogs/solid-kit/downloads/adsq-solid-kit-'+version+'.tgz'));
const dir = await mkdtemp(join(tmpdir(),'adsq-solid-kit-consumer-'));
try {
 await writeFile(join(dir,'package.json'),'{"name":"solid-kit-consumer","private":true,"type":"module"}');
 execFileSync('npm',['install','--offline','--ignore-scripts','--legacy-peer-deps','--no-audit','--no-fund','--cache',join(dir,'.npm-cache'),archive],{cwd:dir,stdio:'inherit'});
 assert.deepEqual(await readdir(join(dir,'node_modules/@adsq')),['solid-kit']);
 await symlink(join(root,'node_modules/solid-js'),join(dir,'node_modules/solid-js'),'junction');
 await writeFile(join(dir,'index.html'),'<!doctype html><meta charset="utf-8"><div id="app"></div><script type="module" src="/main.tsx"></script>');
 await writeFile(join(dir,'main.tsx'),`
import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import { Kbd, KitButton } from '@adsq/solid-kit';
import '@adsq/solid-kit/tokens.css';
const [saved,setSaved] = createSignal(false);
render(() => <><Kbd>⌘ K</Kbd><KitButton onClick={() => setSaved(true)}>{saved() ? 'Saved' : 'Save'}</KitButton></>, document.getElementById('app')!);
`);
 const { build }=await import(pathToFileURL(require.resolve('vite')));
 const plugin=await import(pathToFileURL(require.resolve('vite-plugin-solid')));
 await build({root:dir,configFile:false,plugins:[(typeof plugin.default==='function'?plugin.default:plugin.default.default)()],resolve:{dedupe:['solid-js']},logLevel:'warn'});
 const browser=await require('playwright').chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('https://solid-kit-consumer.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname;
   const file=pathname==='/'?'index.html':pathname.slice(1);
   const ct=pathname.endsWith('.js')?'text/javascript':pathname.endsWith('.css')?'text/css':'text/html;charset=utf-8';
   await route.fulfill({contentType:ct,body:await readFile(join(dir,'dist',file))});
  });
  await page.goto('https://solid-kit-consumer.test/');
  const kbd=page.locator('kbd');
  await kbd.waitFor();
  assert.equal(await kbd.textContent(),'⌘ K');
  assert.equal(await kbd.evaluate(el=>getComputedStyle(el).borderTopStyle),'solid');
  await page.getByRole('button',{name:'Save',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Saved',exact:true}).count(),1);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
 console.log('Solid Kit tarball: clean install, Vite build, Kbd styling and reactive button passed.');
}finally{await rm(dir,{recursive:true,force:true});}
