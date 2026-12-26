// node showcase/llms.mjs [--check]: llms/{solid,react,angular}.txt, every part with its properties on a few lines, for coding agents.
// The names and types come from the sources, through generate-api-tables.mjs.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { groups } from "./src/catalog.mjs";

const root = fileURLToPath(new URL("..", import.meta.url)), stage = await mkdtemp(join(tmpdir(), "kit-llms-"));
let tables;
try {
  await mkdir(join(stage, "src")); await cp(join(root, "showcase/generate-api-tables.mjs"), join(stage, "generate-api-tables.mjs"));
  await symlink(root, join(stage, "upstream"), "junction"); await symlink(join(root, "node_modules"), join(stage, "node_modules"), "junction");
  execFileSync(process.execPath, ["--preserve-symlinks", "--preserve-symlinks-main", join(stage, "generate-api-tables.mjs")], { cwd: stage, stdio: "pipe" });
  tables = JSON.parse(await readFile(join(stage, "src/api-tables.json"), "utf8"));
} finally { await rm(stage, { recursive: true, force: true }); }

// Tags of Angular come from its compiled declarations.
const compiled = join(root, "dist/angular/adapters/angular"), tags = {};
for (const file of await readdir(compiled)) if (file.endsWith(".d.ts")) for (const [, name, selector] of (await readFile(join(compiled, file), "utf8")).matchAll(/ɵɵ(?:Component|Directive)Declaration<(\w+)(?:<[^>]*>)?, "([^"]+)"/g)) tags[name] = selector;

/** Functions and named types an app may import beside the parts. */
function extras(framework) {
  const entry = join(root, { solid: "src/index.tsx", react: "adapters/react/index.tsx", angular: "dist/angular/adapters/angular/index.d.ts" }[framework]);
  const program = ts.createProgram([entry], { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ["lib.es2023.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
    jsx: framework === "react" ? ts.JsxEmit.ReactJSX : ts.JsxEmit.Preserve, jsxImportSource: framework === "react" ? "react" : "solid-js", strict: true, skipLibCheck: true, experimentalDecorators: true, noEmit: true, types: [] });
  const checker = program.getTypeChecker(), tidyText = text => text.replace(/\s*\/\*\*?[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/^export (declare )?/, "").replace(/ \| undefined\b/g, "").replace(/[ ;]+$/, "").trim(), types = [], functions = [];
  for (const found of checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(entry)))) {
    const symbol = found.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(found) : found, node = symbol.declarations?.[0]; if (!node) continue;
    if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) { const text = tidyText(node.getText()); if (!/Props$/.test(found.name) && text.length < 420) types.push(text); }
    else if (/^[a-z]/.test(found.name) && symbol.flags & ts.SymbolFlags.Value) {
      const about = ts.displayPartsToString(symbol.getDocumentationComment(checker)).replace(/\s+/g, " ").trim(), type = checker.getTypeOfSymbolAtLocation(symbol, node), written = found.name === "toast" ? type.getCallSignatures().map(one => checker.signatureToString(one, node, ts.TypeFormatFlags.NoTruncation)).join(" | ") : checker.typeToString(type, node, ts.TypeFormatFlags.NoTruncation);
      const text = tidyText(written.replace(/import\("[^"]*"\)\./g, ""));
      if (text.length < 420) functions.push(`${found.name}: ${text}${about ? ` // ${about}` : ""}`);
    }
  }
  return { types: types.sort(), functions: functions.sort() };
}

const skins = (await readdir(join(root, "src/skins"))).filter(file => file.endsWith(".css")).map(file => file.slice(0, -4)).join(", ");
const everywhere = new Set(["parts", "style", "class", "classList", "className", "id", "ref", "role", "type", "tabindex", "tabIndex", "aria-label", "autofocus", "autoFocus", "onClick"]);
const tidy = type => type.replace(/\s*\| undefined\b/g, "").replace(/EventEmitter<(.*)>$/, "$1").replace(/^\((\(.*\) => .*)\)$/, "$1").replace(/^readonly /, "");
const property = ({ name, type, description = "" }) => {
  const must = /^Required/.test(description), said = description.replace(/^(Required|Optional) (prop|input)\.\s*|^Output event\.\s*|Angular applies an input transform; the resolved field type is shown\.\s*|^Forwarded (input|output) from \w+\.\s*/g, "").replace(/^Angular applies .*? shown\.\s*/, "");
  if (type === "Projected content") return `slot ${name}`;
  if (type.startsWith("TemplateRef") && /^Projected/.test(description)) return "an ng-template inside";
  return `${/^(Output|Forwarded output)/.test(description) ? `(${name})` : name}${must ? "*" : ""}: ${tidy(type)}${said ? ` // ${said}` : ""}`;
};
const heads = {
  solid: `Package @adsq/solid-kit, for Solid 1.9, and for Solid 2 with the resolve condition "solid-2". TSX source: the app's own Solid plugin compiles it.
import "@adsq/solid-kit/tokens.css"; import { Card, KitButton } from "@adsq/solid-kit"; // each part brings its styles
Callbacks of lists get accessors: \`row().name\`. A field is controlled: value and its callback.
Every part also takes class, style, ref, handlers and data-* of its element; \`parts\` passes them to the elements inside.`,
  react: `Package @adsq/react-kit, or @adsq/solid-kit/react from the Git package, for React 19.
import "@adsq/react-kit/styles.css"; import { Card, KitButton } from "@adsq/react-kit";
Callbacks of lists get records: \`row.name\`. A field is controlled: value and its callback.
Every part also takes className, style, ref, handlers and data-* of its element; \`parts\` passes them to the elements inside.`,
  angular: `Package @adsq/angular-kit, or @adsq/solid-kit/angular from the Git package, for Angular 20.3 to 22. Standalone, OnPush, works without zone.js.
Global stylesheet: @import "@adsq/angular-kit/tokens.css"; @import "@adsq/angular-kit/styles.css";
Put the class in \`imports\` of your component and write its tag. (name) is an output, with the type of $event. A slot is an attribute on an element inside.
\`[(value)]\` works where there are value and (valueChange). Ordinary attributes and events of a native element stay as they are.`,
};
const write = framework => {
  const seen = new Set(), lines = [`# ${{ solid: "Solid", react: "React", angular: "Angular" }[framework]} Kit`, "", heads[framework], "* marks a required property. Slot is text or elements.", "",
    `Look: data-theme="light|dark" and data-skin on <html> or on a part of the page, with the sheet skins/<name>.css. Skins: ${skins}.`,
    "Colours in your own CSS: var(--background), --sheet, --ink, --muted, --accent, --border, --control, --field-bg, --positive, --negative. No fixed colours, so that every skin fits.",
    "toast(\"Saved\") from anywhere, with one Toaster on the page; toast.update(id, …), toast.close(id), toast.promise(work, { loading, done, failed }). Icons are parts too: <CheckIcon/>" + (framework === "angular" ? " is <svg [kitIcon]=\"icon\"/> with icon = CheckIcon." : "."), ""];
  for (const { id, title, items } of groups) {
    if (id === "icons") { lines.push(`## Icons`, "", items.map(item => item.name).join(", "), ""); continue; }
    lines.push(`## ${title}`, "");
    for (const { name, summary } of items) {
      const rows = tables[framework][name]; assert(rows, `${framework} has no ${name}`); seen.add(name);
      lines.push(`### ${name}${framework === "angular" && tags[name] ? ` <${tags[name]}>` : ""}`, summary, ...rows.filter(row => !everywhere.has(row.name) || framework === "angular").map(row => "- " + property(row)), "");
    }
  }
  const { types, functions } = extras(framework); lines.push("## Functions", "", ...functions.map(line => "- " + line), "", "## Types", "", ...types.map(line => "- " + line), "");
  return lines.join("\n").replace(/\n+$/, "\n");
};
await mkdir(join(root, "llms"), { recursive: true });
for (const framework of ["solid", "react", "angular"]) {
  const file = join(root, "llms", framework + ".txt"), text = write(framework);
  if (process.argv.includes("--check")) assert.equal(await readFile(file, "utf8"), text, `llms/${framework}.txt is out of date: npm run build:angular, then node showcase/llms.mjs`);
  else { await writeFile(file, text); console.log(`llms/${framework}.txt: ${(text.length / 1024).toFixed(0)} kB`); }
}
