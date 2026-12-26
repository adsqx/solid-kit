import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { styleGraph } from "../adapters/styles-graph.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const output = resolve(process.argv[2] ?? join(root, "dist/catalogs/react-kit/downloads"));
const require = createRequire(join(root, "package.json"));
const ts = require("typescript");
const { build } = require("esbuild");
const sourceManifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const entry = join(root, "adapters/react/index.tsx");
const stage = await mkdtemp(join(tmpdir(), "adsq-react-kit-"));
const peerDependencies = Object.fromEntries(["react", "react-dom"].map(key => [key, sourceManifest.peerDependencies[key]]));
const run = (args, cwd) => execFileSync("npm", args, { cwd, encoding: "utf8", shell: process.platform === "win32" });

try {
  const configPath = join(root, "adapters/react/tsconfig.json");
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(configPath));
  const options = { ...parsed.options, noEmit: false, noEmitOnError: true, declaration: true, rootDir: root, outDir: stage };
  const host = ts.createCompilerHost(options);
  const css = await build({
    absWorkingDir: root, entryPoints: [entry], outdir: stage, write: false,
    format: "esm", bundle: true, jsx: "automatic", jsxImportSource: "react",
    external: ["react", "react-dom"], metafile: true, charset: "utf8",
  });
  const emittedCss = css.outputFiles.find(file => file.path.endsWith(".css"));
  if (!emittedCss) throw Error("React component CSS not emitted.");
  const sourceFiles = [entry, join(root, "src/css.d.ts")];
  const program = ts.createProgram(sourceFiles, options, host);
  const errors = [...parsed.errors, ...ts.getPreEmitDiagnostics(program)];
  if (errors.length) throw Error(ts.formatDiagnosticsWithColorAndContext(errors, host));
  const formatModulePaths = context => {
    const { factory } = context;
    return source => {
      const statements = source.statements.flatMap(node => {
        if (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node)) return [node];
        if (!node.moduleSpecifier || !ts.isStringLiteral(node.moduleSpecifier)) return [node];
        const specifier = node.moduleSpecifier.text;
        if (specifier.endsWith(".css")) return [];
        if (!specifier.startsWith(".")) return [node];
        const resolved = ts.resolveModuleName(specifier, source.fileName, options, host).resolvedModule;
        if (!resolved) throw Error("Cannot resolve " + specifier + " in " + source.fileName);
        if (!/\.[cm]?tsx?$/.test(resolved.resolvedFileName)) throw Error("Unexpected module: " + resolved.resolvedFileName);
        const normalized = relative(dirname(source.fileName), resolved.resolvedFileName).split("\\").join("/").replace(/\.[cm]?tsx?$/, ".js");
        const literal = factory.createStringLiteral(normalized.startsWith(".") ? normalized : "./" + normalized);
        return [ts.isImportDeclaration(node)
          ? factory.updateImportDeclaration(node, node.modifiers, node.importClause, literal, node.attributes)
          : factory.updateExportDeclaration(node, node.modifiers, node.isTypeOnly, node.exportClause, literal, node.attributes)];
      });
      return factory.updateSourceFile(source, statements);
    };
  };
  const writes = [];
  const emitted = program.emit(undefined, (fileName, data) => {
    writes.push(mkdir(dirname(fileName), { recursive: true }).then(() => writeFile(fileName, data)));
  }, undefined, false, { before: [formatModulePaths], afterDeclarations: [formatModulePaths] });
  if (emitted.emitSkipped) throw Error(ts.formatDiagnosticsWithColorAndContext(emitted.diagnostics, host));
  await Promise.all(writes);
  const tokens = await readFile(join(root, "src/tokens.css"), "utf8");
  await writeFile(join(stage, "tokens.css"), tokens);
  await writeFile(join(stage, "styles.css"), tokens + "\n" + emittedCss.text);
  await cp(join(root, "src/skins.css"), join(stage, "skins.css"));
  await cp(join(root, "src/skins"), join(stage, "skins"), { recursive: true });
  await writeFile(join(stage, "style.d.ts"), "export {};\n");
  // One entry for each module that brings its own sheets: an app that uses a few blocks does not need styles.css.
  await mkdir(join(stage, "css"), { recursive: true });
  await mkdir(join(stage, "components"), { recursive: true });
  const checker = program.getTypeChecker();
  for (const [module, sheets] of await styleGraph()) {
    const file = program.getSourceFile(join(root, "adapters/react", module + ".tsx").split("\\").join("/"));
    if (!file) continue;
    const names = checker.getExportsOfModule(checker.getSymbolAtLocation(file))
      .filter(symbol => (symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol).flags & ts.SymbolFlags.Value).map(symbol => symbol.name);
    for (const sheet of sheets) await cp(join(root, "src", sheet), join(stage, "css", sheet));
    await writeFile(join(stage, "components", module + ".js"), '"use client";\n' + sheets.map(sheet => `import "../css/${sheet}";\n`).join("")
      + `export { ${names.join(", ")} } from "../adapters/react/${module}.js";\n`);
    await writeFile(join(stage, "components", module + ".d.ts"), `export * from "../adapters/react/${module}.js";\n`);
  }
  await cp(join(root, "coins"), join(stage, "coins"), { recursive: true });
  await cp(join(root, "LICENSE"), join(stage, "LICENSE"));
  await cp(join(root, "llms/react.txt"), join(stage, "llms.txt"));
  await writeFile(join(stage, "README.md"), "# React Kit\n\nNative React 19 components from the [React Kit catalog](https://reactkit.adsq.work/).\n\n```tsx\nimport \"@adsq/react-kit/styles.css\";\nimport { Kbd } from \"@adsq/react-kit\";\n\nexport const Shortcut = () => <Kbd>⌘ K</Kbd>;\n```\n\nImport styles once in your app entry. With a bundler, an import from `@adsq/react-kit/components/button` brings only the styles of that module (add `tokens.css` once). Skins are optional via `@adsq/react-kit/skins.css`; `@adsq/react-kit/coins/*` exposes the bundled icon assets.\n");
  const styles = Object.fromEntries(["styles.css", "tokens.css", "skins.css"].map(name => [
    "./" + name, { types: "./style.d.ts", default: "./" + name },
  ]));
  await writeFile(join(stage, "package.json"), JSON.stringify({
    name: "@adsq/react-kit", version: sourceManifest.version, description: "Typed, composable UI components for React.",
    type: "module", license: sourceManifest.license, repository: sourceManifest.repository,
    // A file of components/ brings its styles: without the second entry a bundler skips the file and the styles with it.
    sideEffects: ["**/*.css", "./components/*.js"], main: "./adapters/react/index.js", types: "./adapters/react/index.d.ts",
    peerDependencies, exports: {
      ".": { types: "./adapters/react/index.d.ts", import: "./adapters/react/index.js", default: "./adapters/react/index.js" },
      "./components/*": { types: "./components/*.d.ts", import: "./components/*.js", default: "./components/*.js" },
      ...styles, "./skins/*.css": { types: "./style.d.ts", default: "./skins/*.css" }, "./coins/*": "./coins/*", "./package.json": "./package.json",
    },
  }, null, 2) + "\n");
  await mkdir(output, { recursive: true });
  const [packed] = JSON.parse(run(["pack", "--cache", join(stage, "node_modules", ".npm-cache"), "--json", "--pack-destination", output], stage));
  if (packed.name !== "@adsq/react-kit" || basename(packed.filename) !== packed.filename) throw Error("Unexpected package output.");
  console.log(join(output, packed.filename));
} finally {
  await rm(stage, { recursive: true, force: true });
}
