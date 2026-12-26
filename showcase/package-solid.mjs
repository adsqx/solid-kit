import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
if (!process.argv[2]) throw Error('Pass the package output directory');
const out = resolve(process.argv[2]);
const stage = await mkdtemp(resolve(tmpdir(), 'adsq-solid-kit-'));
try {
  const {name,version,type,license,repository,sideEffects,imports,exports:entries,peerDependencies,peerDependenciesMeta} =
    JSON.parse(await readFile(resolve(root,'package.json'),'utf8'));
  const exports = Object.fromEntries(Object.entries(entries).filter(([key]) =>
    !/^\.\/(react|angular)(\W|$)/.test(key)));
  await writeFile(resolve(stage,'package.json'),JSON.stringify({
    name,version,type,license,repository,sideEffects,imports,exports,
    description:'Typed, composable UI components for SolidJS.',
    peerDependencies:{'solid-js':peerDependencies['solid-js'],'@solidjs/web':peerDependencies['@solidjs/web']},peerDependenciesMeta:{'@solidjs/web':peerDependenciesMeta['@solidjs/web']}
  },null,2)+'\n');
  for(const name of ['src','coins','LICENSE','vite.js','vite.d.ts','CUSTOMIZATION.md']){
    await cp(resolve(root,name),resolve(stage,name),{recursive:true});
  }
  await cp(resolve(root,'llms/solid.txt'),resolve(stage,'llms.txt'));
  await writeFile(resolve(stage,'README.md'),'# Solid Kit\n\nSee https://solidkit.adsq.work/installation/ for installation and usage. Every part with its properties is in llms.txt.\n');
  await mkdir(out,{recursive:true});
  execFileSync('npm',['pack','--ignore-scripts','--pack-destination',out],{cwd:stage,stdio:'inherit'});
} finally { await rm(stage,{recursive:true,force:true}); }
