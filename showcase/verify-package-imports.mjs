import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { components, frameworks } from './src/catalog.mjs';
const here=fileURLToPath(new URL('.',import.meta.url));
const {version}=JSON.parse(await readFile(join(here,'upstream','package.json'),'utf8'));
for(const [fw,{entry,host}] of Object.entries(frameworks)){
  const site=join(here,'dist-catalog',fw+'-kit');
  const archive='adsq-'+fw+'-kit-'+version+'.tgz';
  const manifest=JSON.parse(execFileSync('tar',['-xOzf',join(site,'downloads',archive),'package/package.json'],{encoding:'utf8'}));
  assert.equal(manifest.name,entry);
  assert.ok(manifest.exports['.'],entry+' must expose a root import');
  const home=await readFile(join(site,'index.html'),'utf8');
  assert.match(home, /href="\/components\/"/);
  assert.doesNotMatch(home, /class="card-link"/);
  const catalog=await readFile(join(site,'components','index.html'),'utf8');
  assert.equal((catalog.match(/class="card-link"/g)??[]).length,components.length);
  const install=await readFile(join(site,'installation','index.html'),'utf8');
  assert.ok(install.includes('https://'+host+'/downloads/'+archive));
  for (const {slug} of components) {
    const page=await readFile(join(site,'components',slug,'index.html'),'utf8');
    const code=page.split('data-usage-code>')[1].split('</code>')[0];
    assert.ok(code.includes('&quot;'+entry+'&quot;'),fw+'/'+slug+' missing root import');
    assert.doesNotMatch(code,/@adsq\/solid-kit\/(?:angular|react)\b|@adsq\/(?:angular|react)-kit\/(?:angular|react)\b/);
  }
  console.log(entry+': all '+components.length+' examples import the actual package root');
}
