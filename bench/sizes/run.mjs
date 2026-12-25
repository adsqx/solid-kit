#!/usr/bin/env node
// Weight of one working component, per library: the same bundler (esbuild, minified), gzip -9, the framework left outside.
// Each section of cases/<framework>-<library> is one small app; see README.md. `npm start` prints the tables.
import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const here = fileURLToPath(new URL("./", import.meta.url)), root = fileURLToPath(new URL("../../", import.meta.url));
const local = createRequire(here + "package.json"), top = createRequire(root + "package.json");
const { build, transform } = top("esbuild"), { transformAsync } = top("@babel/core");
const solidPreset = top.resolve("babel-preset-solid", { paths: [top.resolve("vite-plugin-solid")] });
const gz = bytes => bytes?.length ? gzipSync(bytes, { level: 9 }).length : 0;

const names = ["button", "card", "dialog", "select", "combobox", "tabs", "table", "datepicker"];
const framework = ["solid-js", "solid-js/web", "solid-js/store", "react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime",
  "@angular/core", "@angular/core/*", "@angular/common", "@angular/common/*", "@angular/forms", "@angular/platform-browser", "@angular/platform-browser/*", "rxjs", "rxjs/*"];
const angularSheets = { button: ["button"], card: ["card"], dialog: ["dialog", "button"], select: ["select"], combobox: ["select"], tabs: ["tabs"], table: ["window"], datepicker: ["calendar"] };

async function sections(file) {
  const out = new Map();
  for (const part of (await readFile(here + "cases/" + file, "utf8")).split(/^\/\/# /m).slice(1)) {
    const at = part.indexOf("\n");
    out.set(part.slice(0, at).trim(), part.slice(at + 1));
  }
  return out;
}
const solidJsx = { name: "solid-jsx", setup(run) {
  run.onLoad({ filter: /\.[jt]sx$/ }, async ({ path }) => ({ loader: "js", contents: await solid(await readFile(path, "utf8"), path) }));
} };
async function solid(source, path) {
  const jsx = (await transform(source, { loader: "tsx", jsx: "preserve" })).code;
  return (await transformAsync(jsx, { filename: path.replace(/\.tsx$/, ".jsx"), babelrc: false, configFile: false, presets: [solidPreset] })).code;
}
const linked = new Map();
const angular = { name: "angular", async setup(run) {
  const linker = (await import(local.resolve("@angular/build/private").replace(/private\.js$/, "tools/babel/plugins/index.js"))).default;
  const link = (await import(top.resolve("@angular/compiler-cli/linker/babel"))).default;
  run.onLoad({ filter: /\.m?js$/ }, async ({ path }) => {
    if (!/[\\/](@angular|dist[\\/]angular|\.ng)[\\/]/.test(path)) return;
    if (!linked.has(path)) {
      const source = await readFile(path, "utf8");
      // What the Angular CLI does with a library that says it has no side effects, so that unused parts can be dropped.
      const result = await transformAsync(source, { filename: path, babelrc: false, configFile: false, compact: false,
        plugins: [link, [linker.markTopLevelPure, { topLevelSafeMode: false }], linker.elideAngularMetadata, linker.adjustTypeScriptEnums, [linker.adjustStaticMembers, { wrapDecorators: true }]] });
      linked.set(path, result.code);
    }
    return { loader: "js", contents: linked.get(path), resolveDir: path.replace(/[\\/][^\\/]*$/, "") };
  });
} };

/** One app that mounts the cases, and what it weighs. A case is a module's source, for Angular the path of the compiled one. */
async function weigh(kind, cases, sheets, external = framework) {
  const each = write => cases.map(write).join("\n");
  const entry = kind === "solid" ? `import { render } from "solid-js/web";\n` + each((_, i) => `import App${i} from "case:${i}"; render(() => <App${i}/>, document.body.appendChild(document.createElement("div")));`)
    : kind === "react" ? `import { createRoot } from "react-dom/client";\n` + each((_, i) => `import App${i} from "case:${i}"; createRoot(document.body.appendChild(document.createElement("div"))).render(<App${i}/>);`)
    : `import { provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser";\n` + each((path, i) => `import { App as App${i} } from "${path}"; bootstrapApplication(App${i}, { providers: [provideZonelessChangeDetection()] });`);
  const virtual = { name: "case", setup(run) {
    run.onResolve({ filter: /^case:/ }, ({ path }) => ({ path: path.slice(5), namespace: "case" }));
    run.onLoad({ filter: /.*/, namespace: "case" }, async ({ path }) => ({ resolveDir: here + "cases", loader: kind === "solid" ? "js" : "tsx",
      contents: kind === "solid" ? await solid(cases[path], here + "cases/case.tsx") : cases[path] }));
  } };
  const options = { absWorkingDir: here, bundle: true, write: false, outdir: "out", minify: true, format: "esm", platform: "browser", external, logLevel: "silent", legalComments: "none",
    define: { "process.env.NODE_ENV": '"production"', ngDevMode: "false", ngJitMode: "false", ngI18nClosureMode: "false" }, nodePaths: [here + "node_modules", root + "node_modules"],
    loader: { ".woff": "empty", ".woff2": "empty", ".png": "empty", ".svg": "empty" } };
  const result = await build({ ...options,
    stdin: { contents: kind === "solid" ? await solid(entry, here + "cases/entry.tsx") : entry, resolveDir: here + "cases", sourcefile: "entry.tsx", loader: kind === "solid" ? "js" : "tsx" },
    jsx: "automatic", conditions: kind === "solid" ? ["solid", "browser"] : ["browser"], plugins: [virtual, ...kind === "solid" ? [solidJsx] : kind === "angular" ? [angular] : []] });
  const js = result.outputFiles.find(file => file.path.endsWith(".js")).contents;
  let css = result.outputFiles.find(file => file.path.endsWith(".css"))?.contents;
  if (sheets?.length) css = (await build({ ...options, external: [], stdin: { contents: sheets.map(sheet => `@import "${sheet}";`).join("\n"), resolveDir: root, loader: "css" } })).outputFiles[0].contents;
  return { js: gz(js), css: gz(css), code: Buffer.from(js).toString(), style: css ? Buffer.from(css).toString() : "" };
}

export async function measure() {
  const files = (await readdir(here + "cases")).sort(), results = [];
  // Angular is compiled ahead of time, all cases at once.
  await rm(here + ".ng-src", { recursive: true, force: true }); await rm(here + ".ng", { recursive: true, force: true }); await mkdir(here + ".ng-src", { recursive: true });
  const ng = [];
  for (const file of files.filter(file => file.startsWith("angular-"))) for (const [name, code] of await sections(file)) {
    const id = file.replace(/\.ts$/, "") + "-" + name;
    await writeFile(here + ".ng-src/" + id + ".ts", code); ng.push({ id, library: file.replace(/^angular-|\.ts$/g, ""), name });
  }
  await writeFile(here + ".ng-src/tsconfig.json", JSON.stringify({ compilerOptions: { target: "ES2022", module: "ES2022", moduleResolution: "bundler", rootDir: ".", outDir: "../.ng", strict: false, skipLibCheck: true, experimentalDecorators: true, lib: ["ES2022", "DOM"], types: [] },
    angularCompilerOptions: { compilationMode: "partial" }, files: ng.map(one => one.id + ".ts") }));
  execFileSync(process.execPath, [root + "node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js", "-p", here + ".ng-src/tsconfig.json"], { stdio: "inherit" });
  const theme = here + "node_modules/@angular/material/prebuilt-themes/azure-blue.css";
  const compiled = one => "../.ng/" + one.id + ".js", ownSheets = list => ["./src/tokens.css", ...new Set(list.flatMap(name => angularSheets[name]))].map(sheet => sheet.endsWith(".css") ? sheet : `./adapters/angular/styles/${sheet}.css`);
  const styled = (kind, library, name, list) => kind === "angular" ? library === "kit" ? ownSheets(name === "all" ? list : [name]) : [theme] : undefined;
  const add = async (kind, library, name, cases, parts) => {
    const sheets = styled(kind, library, name, parts), tokens = library === "kit" && kind !== "angular" ? cases.map(code => code + `\nimport "../../../src/tokens.css";`) : cases;
    results.push({ kind, library, name, cases, sheets, ...await weigh(kind, tokens, sheets) });
  };
  for (const library of new Set(ng.map(one => one.library))) {
    const own = ng.filter(one => one.library === library);
    for (const one of own) await add("angular", library, one.name, [compiled(one)]);
    await add("angular", library, "all", own.map(compiled), own.map(one => one.name));
  }
  for (const file of files.filter(file => file.endsWith(".tsx"))) {
    const [, kind, library] = /^(solid|react)-(\w+)\.tsx$/.exec(file), cases = await sections(file);
    for (const [name, code] of cases) await add(kind, library, name, [code]);
    if (cases.size === names.length) await add(kind, library, "all", [...cases.values()]);
  }
  return results;
}

/** Each app again with its framework inside, opened in Chromium: it has to draw something and report no error. */
async function check(results) {
  const { chromium } = top("playwright"), browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
  let failed = 0;
  const single = results.filter(one => one.name !== "all");
  for (const one of single) {
    const cases = one.library === "kit" && one.kind !== "angular" ? one.cases.map(code => code + `\nimport "../../../src/tokens.css";`) : one.cases;
    const { code, style } = await weigh(one.kind, cases, one.sheets, []);
    const page = await browser.newPage(), errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => message.type() === "error" && errors.push(message.text()));
    await page.setContent(`<!doctype html><style>${style}</style><body><app-root></app-root>`);
    await page.addScriptTag({ content: code, type: "module" });
    await page.waitForTimeout(150);
    const controls = await page.locator("button, input, [role], table, h2, section, article, mat-card, .MuiCard-root").count();
    if (errors.length || !controls) { failed++; console.error(`${one.kind} ${one.library} ${one.name}: ${errors[0] ?? "nothing on the page"}`); }
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${one.kind}-${one.library}-${one.name}.png` });
    await page.close();
  }
  await browser.close();
  console.error(`${single.length - failed} of ${single.length} apps drew without errors`);
  if (failed) process.exitCode = 1;
}

const libraries = { solid: [["kit", "Solid Kit"], ["kobalte", "Kobalte"], ["ark", "Ark UI"], ["tanstack", "TanStack Table"]],
  react: [["kit", "React Kit"], ["radix", "Radix"], ["mui", "MUI"], ["aria", "react-aria"], ["rdp", "day-picker + Radix"], ["tanstack", "TanStack Table"]],
  angular: [["kit", "Angular Kit"], ["material", "Material"]] };
const kb = bytes => (bytes / 1000).toFixed(1);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const results = await measure();
  for (const [kind, columns] of Object.entries(libraries)) {
    console.log(`\n### ${kind[0].toUpperCase() + kind.slice(1)} (kB gzip: script + styles)\n`);
    console.log("| Component | " + columns.map(([, label]) => label).join(" | ") + " |");
    console.log("|---|" + columns.map(() => "---:").join("|") + "|");
    for (const name of [...names, "all"]) {
      const cells = columns.map(([library]) => { const one = results.find(made => made.kind === kind && made.library === library && made.name === name); return one ? kb(one.js) + (one.css ? " + " + kb(one.css) : "") : "—"; });
      console.log("| " + (name === "all" ? "all eight in one app" : name) + " | " + cells.join(" | ") + " |");
    }
  }
  if (process.argv.includes("--check")) await check(results);
  if (process.argv.includes("--json")) await writeFile(here + "results.json", JSON.stringify(results.map(({ kind, library, name, js, css }) => ({ kind, library, name, js, css })), null, 1));
}
