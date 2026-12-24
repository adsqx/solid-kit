import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { components } from "./src/catalog.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, process.env.KIT_ROOT ?? "upstream");
const out = resolve(here, process.env.CATALOG_OUT ?? "dist-catalog", "react-kit", "assets");
const require = createRequire(resolve(root, "package.json"));
const { build } = require("esbuild");
const ts = require("typescript");
const path = resolve(here, "src/react-previews.tsx");
const input = ts.createSourceFile(path, await readFile(path, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declarations = input.statements.filter(ts.isVariableStatement).flatMap(node => [...node.declarationList.declarations]);
const named = name => declarations.find(node => node.name.getText(input) === name)?.initializer;
const base = 'import "@adsq/solid-kit/tokens.css";\nimport * as k from "@adsq/solid-kit/react";';
const snippets = Object.fromEntries(named("demos").properties.map(node => {
  const name = node.name.getText(input);
  const expr = node.initializer;
  if (!ts.isArrowFunction(expr)) throw Error("Expected JSX example factory for " + name);
  const source = expr.body.getText(input);
  const hooks = [...new Set(source.match(/\buse(?:State|Effect|Memo|Ref|Id)\b/g) ?? [])];
  const body = ts.isBlock(expr.body) ? source : "{\n  return " + source + ";\n}";
  return [name, (hooks.length ? 'import { '+hooks.join(", ")+' } from "react";\n' : "") + base + "\n\nexport function Example() " + body];
}));
for (const node of named("icons").properties) {
  const name = node.name.getText(input);
  snippets[name] = base + "\n\nexport function Example() {\n  return <k." + name + " width={24} height={24}/>;\n}";
}
const expected = new Set(components.map(item => item.name));
const actual = new Set(Object.keys(snippets));
const missing = [...expected].filter(name => !actual.has(name));
const extra = [...actual].filter(name => !expected.has(name));
if (missing.length || extra.length) throw Error("React coverage mismatch: " + JSON.stringify({ missing, extra }));

if (process.argv.includes("--check-snippets")) {
  const virtual = new Map(Object.entries(snippets).map(([name, code]) => [resolve(root, `.catalog-${name}.tsx`), code]));
  const options = {
    strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true,
    noPropertyAccessFromIndexSignature: true, noUnusedLocals: true, skipLibCheck: true,
    noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
    baseUrl: root, paths: { "@adsq/solid-kit/react": ["adapters/react/index.tsx"] },
    types: [], lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  };
  const host = ts.createCompilerHost(options);
  const old = host.getSourceFile;
  host.getSourceFile = (name, ...args) => virtual.has(name)
    ? ts.createSourceFile(name, virtual.get(name), options.target, true, ts.ScriptKind.TSX)
    : old(name, ...args);
  const program = ts.createProgram([...virtual.keys()], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length) throw Error(ts.formatDiagnosticsWithColorAndContext(diagnostics, host));
  console.log("Strict standalone TSX snippets:", virtual.size);
}
await writeFile(resolve(here, "react-usage.json"), JSON.stringify(snippets));


await build({
  absWorkingDir: here, entryPoints: { previews: path }, outdir: out,
  bundle: true, minify: true, charset: "utf8", format: "esm", platform: "browser", target: "es2022",
  jsx: "automatic", jsxImportSource: "react",
  nodePaths: [resolve(root, "node_modules")],
  define: { "process.env.NODE_ENV": JSON.stringify("production"), __REACT_USAGE__: JSON.stringify(snippets) },
  plugins: [{ name: "resolve-kit-source", setup: b => {
    b.onResolve({ filter: /^\.\.\/upstream\// }, ({ path: imported }) => {
      const file = resolve(root, imported.slice("../upstream/".length));
      return { path: file.endsWith(".css") ? file : file + ".tsx" };
    });
  } }],
});
console.log("React native examples:", actual.size, "→", out);
