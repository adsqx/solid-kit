// The same tests on Solid 2: a copy of the kit beside an install of solid-js 2. `node solid2/test.mjs [part of a name…]`
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const home = dirname(fileURLToPath(import.meta.url)), root = dirname(home), work = join(home, "work"), wanted = process.argv.slice(2);
const run = (command, args, cwd) => spawnSync(command, args, { cwd, stdio: "inherit" }).status ?? 1;
if (!existsSync(join(home, "node_modules/solid-js")) && run("npm", ["ci"], home)) process.exit(1);

rmSync(work, { recursive: true, force: true });
for (const name of ["src", "test", "adapters", "coins", "demo", "package.json", "tsconfig.json", "vite.js", "README.md", "CUSTOMIZATION.md", "bench/dashboards/package.json"]) cpSync(join(root, name), join(work, name), { recursive: true });
// The tools of the kit, with everything of Solid and Vite from here.
const modules = join(work, "node_modules"), own = name => /^(solid-|vite|@solidjs|babel-preset-solid)/.test(name);
mkdirSync(modules);
for (const [from, names] of [[join(root, "node_modules"), name => !own(name)], [join(home, "node_modules"), own]])
  for (const name of readdirSync(from)) if (!name.startsWith(".") && names(name)) symlinkSync(join(from, name), join(modules, name));
mkdirSync(join(modules, "vite-plugin-solid"));
writeFileSync(join(modules, "vite-plugin-solid/package.json"), JSON.stringify({ name: "vite-plugin-solid", type: "module", exports: "./index.js" }));
cpSync(join(home, "tools/vite-plugin-solid.mjs"), join(modules, "vite-plugin-solid/index.js"));
cpSync(join(home, "tools/solid-jsx.mjs"), join(work, "test/solid-jsx.mjs"));
// What moved to another package.
for (const folder of ["test", "demo"]) for (const name of readdirSync(join(work, folder))) if (/\.(tsx|mjs)$/.test(name) && name !== "solid-jsx.mjs") {
  const file = join(work, folder, name), code = readFileSync(file, "utf8");
  writeFileSync(file, code.replaceAll('"solid-js/web"', '"@solidjs/web"').replaceAll('"solid-js/store"', '"solid-js"').replace(/import type \{([^}]*\bJSX\b[^}]*)\} from "solid-js"/, 'import type {$1} from "@solidjs/web"'));
}

const { scripts } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const commands = [["node", "--conditions=solid-2", "--experimental-strip-types", "--test", ...readdirSync(join(work, "test")).filter(name => name.endsWith(".test.mjs")).map(name => "test/" + name)], ["npx", "vite", "build", "demo"],
  ...[...scripts["test:browser"].matchAll(/test\/\S+\.mjs/g)].map(([file]) => ["node", "--conditions=solid-2", file])].filter(line => !wanted.length || wanted.some(part => line.join(" ").includes(part)));
const failed = [];
for (const [command, ...args] of commands) { const code = run(command, args, work); console.log(`[solid 2] exit ${code}: ${[command, ...args].join(" ")}`); if (code) failed.push(args.join(" ")); }
if (!process.env.KEEP) rmSync(work, { recursive: true, force: true });
console.log(failed.length ? `[solid 2] failed: ${failed.length} of ${commands.length}\n${failed.join("\n")}` : `[solid 2] ${commands.length} commands passed`);
process.exit(failed.length ? 1 : 0);
