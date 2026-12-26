import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readdir, readFile, rename, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here,'..');
const deps = join(root,'node_modules');
if(!existsSync(join(deps,'typescript'))) throw new Error('Run npm ci from the repository root first.');
const stage=await mkdtemp(join(tmpdir(),'solid-kit-catalog-'));
const run=(script)=>execFileSync(process.execPath,[join(stage,script)],{cwd:stage,stdio:'inherit'});
try {
  for(const entry of await readdir(here,{withFileTypes:true})){
    if(entry.name==='src'||entry.isFile()&&/\.(?:mjs|json|txt|css|py)$/.test(entry.name)&&entry.name!=='run.mjs')
      await cp(join(here,entry.name),join(stage,entry.name),{recursive:entry.isDirectory()});
  }
  await symlink(root,join(stage,'upstream'),'junction');
  await symlink(deps,join(stage,'node_modules'),'junction');
  execFileSync('npm',['run','build:angular'],{cwd:root,stdio:'inherit',shell:process.platform==='win32'});
  execFileSync(process.execPath,[join(deps,'vite/bin/vite.js'),'build','templates','--logLevel','warn'],{cwd:root,stdio:'inherit'});
  run('generate-api-tables.mjs');
  execFileSync(process.execPath,[join(here,'llms.mjs'),...process.argv.includes('--test')?['--check']:[]],{cwd:root,stdio:'inherit'});
  run('build-solid-previews.mjs');
  run('build-react-previews.mjs');
  run('build-angular-previews.mjs');
  run('build-catalog.mjs');
  for (const fw of ['solid','angular','react']) {
    execFileSync(process.execPath,[join(here,'package-'+fw+'.mjs'),join(stage,'dist-catalog',fw+'-kit','downloads')],{cwd:root,stdio:'inherit'});
  }
  run('verify-package-imports.mjs');
  if(process.argv.includes('--test')) {
    const version=JSON.parse(await readFile(join(root,'package.json'),'utf8')).version;
    for (const fw of ['solid','angular','react']) {
      const archive=join(stage,'dist-catalog',fw+'-kit','downloads','adsq-'+fw+'-kit-'+version+'.tgz');
      const args=fw==='angular'?[join(stage,'src','angular-usage.json')]:fw==='react'?[join(stage,'react-usage.json')]:[];
      execFileSync(process.execPath,[join(here,'test-'+fw+'-package.mjs'),archive,...args],{cwd:root,stdio:'inherit'});
    }
    run('docs-layout.browser.mjs');
    run('parity-smoke.mjs');
    run('react-preview-smoke.mjs');
    run('test-angular-previews.mjs');
  }
  if(process.argv.includes('--visual')) run('visual-catalog.mjs');
  const output=resolve(root,'dist','catalogs');
  await mkdir(join(root,'dist'),{recursive:true});
  const temp=await mkdtemp(join(root,'dist','.catalogs-next-'));
  try{
    await cp(join(stage,'dist-catalog'),temp,{recursive:true});
    await rm(output,{recursive:true,force:true});
    await rename(temp,output);
  }finally{await rm(temp,{recursive:true,force:true});}
  console.log('Catalogs built in dist/catalogs/{solid,angular,react}-kit');
}finally{await rm(stage,{recursive:true,force:true});}
