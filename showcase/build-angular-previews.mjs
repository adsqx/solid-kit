import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cp, mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { examples } from './src/angular-examples.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const up = resolve(root, 'upstream');
const target = resolve(root, process.argv[2] ?? 'dist-catalog/angular-kit');
const req = createRequire(resolve(up,'package.json'));
const { build } = req('esbuild');
const exportList = await readFile(resolve(up,'src/index.tsx'),'utf8');
const icons = [...(await readFile(resolve(up,'src/icons.tsx'),'utf8')).matchAll(/^export const (\w+Icon)/gm)].map(m=>m[1]);
const required = [...exportList.matchAll(/^export \{ (.*?) \} from/gm)].flatMap(([,list])=>list.split(',').map(p=>p.trim()).filter(p=>/^[A-Z]\w+$/.test(p))).concat(icons);
const missing = required.filter(name=>!examples[name]);
if (missing.length) throw Error('Angular preview missing: '+missing.join(', '));

const out = await mkdir(resolve(target, 'assets'), {recursive:true});
void out;
const runtime = [
  'import { ApplicationRef, ChangeDetectionStrategy, Component, createComponent, provideZonelessChangeDetection } from "@angular/core";',
  'import { createApplication } from "@angular/platform-browser";',
  'import * as Kit from "../upstream/adapters/angular/index.js";',
  'import * as Icons from "../upstream/adapters/angular/icons.js";',
  'const toast = Kit.toast;',
];
const snippets = {};
for (const name of required) {
  const { imports,template,fields = '' } = examples[name];
  const publicFields = name === 'RankedTable' ? fields.replace(/reverse\(\) \{[^}]+\}$/, '') : fields;
  const runtimeTemplate = name === 'RankedTable'
    ? template.replace('<kit-ranked-table ', '<kit-ranked-table (catalog-reverse-ranking)="reverse()" ')
    : template;
  const components = imports.filter(name=>name!=='toast');
  const iconFields = [...fields.matchAll(/Icons\.(\w+)/g)].map(m=>m[1]);
  const className = name+'Example';
  const selector = 'kit-catalog-'+name.replace(/([a-z])([A-Z])/g,'$1-$2').toLowerCase();
  const component = (canonical) => `@Component({
  selector: "${selector}",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [${canonical ? components.join(', ') : components.map(p=>'Kit.'+p).join(', ')}],
  template: \`${canonical ? template : runtimeTemplate}\`
})
export class ${className} {
  ${canonical ? publicFields.replaceAll('Icons.','') : fields}
}`;
  runtime.push(component(false));
  snippets[name] = [
    'import { ChangeDetectionStrategy, Component } from "@angular/core";',
    'import { '+Array.from(new Set([...imports,...iconFields])).join(', ')+' } from "@adsq/solid-kit/angular";',
    '',
    component(true)
  ].join('\n');
}
runtime.push(`
const previews = { ${required.map(name=>name+': '+name+'Example').join(', ')} } satisfies Record<string, unknown>;
const snippets = ${JSON.stringify(snippets)} satisfies Record<string, string>;
type Preview = keyof typeof previews;
let app: Promise<ApplicationRef> | undefined;
export const supported = Object.freeze(Object.keys(previews));
export function usage(name: string): string {
  return Object.hasOwn(snippets, name) ? snippets[name as Preview] : '';
}
export async function mountPreview(host: HTMLElement, name: string): Promise<() => void> {
  if (!Object.hasOwn(previews,name)) throw new Error('Unknown component: '+name);
  app ??= createApplication({providers:[provideZonelessChangeDetection()]});
  const ready = await app;
  const node = document.createElement('kit-catalog-angular');
  host.append(node);
  const component = createComponent(previews[name as Preview], {hostElement:node, environmentInjector:ready.injector});
  ready.attachView(component.hostView);
  component.changeDetectorRef.detectChanges();
  // Angular's width-dependent chart computes on its first ResizeObserver pass.
  // Keep the preview loading until those nonempty points produce their path.
  if (name === 'LineChart' && !node.querySelector('.kit-line-path')) {
    await new Promise<void>((done) => {
      const finish = () => { observer.disconnect(); clearTimeout(deadline); done(); };
      const observer = new MutationObserver(() => { if (node.querySelector('.kit-line-path')) finish(); });
      const deadline = setTimeout(finish, 1000);
      observer.observe(node, { childList: true, subtree: true });
    });
  }
  host.setAttribute('data-native-preview','angular');
  return Object.assign(() => {
    ready.detachView(component.hostView);
    component.destroy();
    node.remove();
    host.removeAttribute('data-native-preview');
  }, { reverseRankingForTest: name === 'RankedTable' ? () => {
    node.querySelector('kit-ranked-table')?.dispatchEvent(new Event('catalog-reverse-ranking'));

  } : undefined });
}
`);

await writeFile(resolve(root,'src/catalog-angular.generated.ts'),runtime.join('\n'));
await writeFile(resolve(root,'src/angular-usage.json'),JSON.stringify(snippets,null,2)+'\n');
execFileSync(process.execPath,[resolve(up,'node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js'),'-p','tsconfig.angular-catalog.json'],{cwd:root,stdio:'inherit'});

const {transformAsync}=req('@babel/core');
const {default: linker}=await import(pathToFileURL(req.resolve('@angular/compiler-cli/linker/babel')));
const angularPlugin = {
  name:'angular-linker',
  setup(ctx) {
    ctx.onLoad({filter:/@angular\/.*\.mjs$/}, async ({path}) => {
      const source=await readFile(path,'utf8');
      if(!source.includes('ɵɵngDeclare')) return;
      const result=await transformAsync(source,{filename:path,plugins:[linker],configFile:false,babelrc:false,compact:true});
      return {contents:result.code};
    });
  },
};
await build({absWorkingDir:root,outfile:resolve(target,'assets/previews.js'),entryPoints:['.aot/src/catalog-angular.generated.js'],bundle:true,minify:true,format:'esm',target:'es2022',plugins:[angularPlugin],define:{ngDevMode:'false',ngJitMode:'false',ngI18nClosureMode:'false'}});
await build({absWorkingDir:root,outfile:resolve(target,'assets/previews.css'),bundle:true,minify:true,
  stdin:{contents:`@import "./upstream/src/tokens.css";
    @import "./upstream/src/skins.css";
    @import "./upstream/adapters/angular/styles.css";
    kit-catalog-angular { display:contents; }
    .specimen > kit-catalog-angular > * { min-width:0; max-width:100%; }
    .specimen > kit-catalog-angular > :is([data-frame="wide"],[data-frame="stack"],.kit-card,.kit-field,.kit-table,.kit-stretch) { width:100%; }
    .specimen > kit-catalog-angular > [data-frame="stack"] { display:grid; gap:12px; }
    kit-catalog-angular kit-sidebar { display:block; }
    kit-catalog-angular kit-split [data-demo-art] { min-height:8rem; }
    kit-catalog-angular kit-hover-card button,kit-catalog-angular kit-tooltip button { flex:none; }
    .catalog-sidebar-specimen { position:relative; }
    .catalog-sidebar-specimen .kit-sidebar { position:static; height:15rem; min-height:0; }
  `,loader:'css',resolveDir:root}});
await cp(resolve(up,'coins'),resolve(target,'coins'),{recursive:true});
console.log('Native Angular AOT previews:', required.length);
