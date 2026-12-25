import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
const require = createRequire(resolve(here, 'upstream/package.json'));
const ts = require('typescript');
const { build } = await import(pathToFileURL(resolve(here, 'upstream/node_modules/vite/dist/node/index.js')));
const pluginModule = await import(pathToFileURL(require.resolve('vite-plugin-solid')));
const solid = typeof pluginModule.default === 'function' ? pluginModule.default : pluginModule.default.default;

const entry = resolve(here, 'src/solid-previews.tsx');
const source = ts.createSourceFile(entry, await readFile(entry, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declarations = new Map(), snippets = Object.create(null);
let views;
for (const statement of source.statements) {
  if (!ts.isVariableStatement(statement)) continue;
  for (const declaration of statement.declarationList.declarations) {
    if (!ts.isIdentifier(declaration.name)) continue;
    if (declaration.name.text === 'views') views = declaration.initializer;
    else if (!['previewNames'].includes(declaration.name.text)) declarations.set(declaration.name.text, statement.getText(source));
  }
}
if (!views || !ts.isObjectLiteralExpression(views)) throw Error('Could not parse Solid examples');
const ref = name => new RegExp('\\b' + name + '\\b');
for (const member of views.properties) {
  if (!ts.isPropertyAssignment(member) || !ts.isIdentifier(member.name)) throw Error('Unexpected Solid example source shape');
  const name = member.name.text, expression = member.initializer.getText(source), need = new Set();
  function include(text) {
    for (const [id, declaration] of declarations) {
      if (!need.has(id) && ref(id).test(text)) { need.add(id); include(declaration); }
    }
  }
  include(expression);
  const helpers = [...declarations].filter(([id]) => need.has(id)).map(([,value]) => value).join('\n');
  const contents = (helpers ? helpers + '\n\n' : '') + 'export default ' + (ts.isIdentifier(member.initializer) ? expression : 'function Example() ' + (ts.isBlock(member.initializer.body) ? member.initializer.body.getText(source) : '{\n  return ' + member.initializer.body.getText(source) + ';\n}'));
  const exports = [...new Set([...contents.matchAll(/\bK\.(\w+)/g)].map(match => match[1]))].sort();
  const solidNames = ['For', 'Show', 'createSignal', 'onMount'].filter(name => ref(name).test(contents));
  snippets[name] = [
    ...(solidNames.length ? [`import { ${solidNames.join(', ')} } from "solid-js";`] : []),
    `import { ${exports.map(name => name === 'Column' ? 'type Column' : name).join(', ')} } from "@adsq/solid-kit";`,
    'import "@adsq/solid-kit/tokens.css";',
    '', contents.replace(/\bK\./g, ''), '',
  ].join('\n');
}
const icons = [...(await readFile(resolve(here,'upstream/src/icons.tsx'),'utf8')).matchAll(/^export const (\w+)/gm)].map(match=>match[1]);
const iconDocs = Object.fromEntries(icons.map(name=>[name,`import { ${name} } from "@adsq/solid-kit";\n\nexport default function Example() {\n  return <${name} width={24} height={24}/>;\n}\n`]));
await writeFile(resolve(here,'solid-usage.json'),JSON.stringify({...snippets,...iconDocs},null,2)+'\n');
if (!process.argv.includes('--snippets-only')) await build({
  configFile: false, root: here, base: './', plugins:[solid()], resolve:{dedupe:['solid-js']},
  define:{__SOLID_USAGE__:JSON.stringify(snippets)},
  publicDir:false,
  build:{
    emptyOutDir:false,
    outDir:resolve(here, 'dist-catalog/solid-kit/assets'),
    target:'es2022',
    minify:'esbuild',
    lib:{entry,formats:['es'],fileName:()=> 'previews.js', cssFileName:'previews'},
    rollupOptions:{output:{inlineDynamicImports:true}},
  },
});
console.log('Solid snippets:', Object.keys(snippets).length, '+ icons');
