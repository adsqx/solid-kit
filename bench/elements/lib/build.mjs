// Makes one page for one element in one arm: production build, one script, one stylesheet, nothing that the element does not use.
// Pages are kept in .out/ and made again only when one of their own sources changed.
import { fork } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { here, home, load } from "./deps.mjs";
import { tell } from "./ndjson.mjs";

const kit = resolve(here, "../../src");
const setup = {
  kit: { page: "solid.tsx", css: join(kit, "tokens.css") },
  html: { page: "solid.tsx", css: join(here, "page/html.css") },
  shadcn: { page: "react.tsx", css: join(here, "shadcn/theme.css"), ui: join(here, "shadcn/ui") },
  solidui: { page: "solid.tsx", css: join(here, "solidui/theme.css"), ui: join(here, "solidui/ui") },
};
const alias = [
  { find: "@adsq/solid-kit", replacement: join(kit, "index.tsx") },
  { find: "@/registry/new-york-v4/ui", replacement: join(here, "shadcn/ui") },
  { find: "~/registry/ui", replacement: join(here, "solidui/ui") },
  { find: "~/lib/utils", replacement: join(here, "solidui/lib/utils.ts") },
];

/** The case, the recipes it uses, and the ones they use. Tailwind reads only these: a page has the CSS of its own element. */
function recipes(file, ui, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, near, name] of readFileSync(file, "utf8").matchAll(/from "(?:\.\/([\w.]+)|(?:@\/registry\/new-york-v4\/ui|~\/registry\/ui)\/([\w-]+))"/g)) recipes(near ? join(dirname(file), near + ".tsx") : join(ui, name + ".tsx"), ui, seen);
  return seen;
}
const caseFile = (element, arm) => join(here, "cases", `${element}.${arm}.tsx`);
const files = folder => readdirSync(folder, { withFileTypes: true, recursive: true }).filter(item => item.isFile()).map(item => join(item.parentPath, item.name));
const stamp = list => { const hash = createHash("sha1"); for (const file of list.sort()) { const about = statSync(file); hash.update(`${file}:${about.mtimeMs}:${about.size}\n`); } return hash.digest("hex"); };

/** job: { arm, elements, kind }. `run` has the stopwatch, `size` shows one record of each element and nothing else;
 * a size page with no elements is the bare framework. */
const folder = job => join(here, ".out", job.kind, job.arm, job.name ?? job.elements[0]);

function sources({ arm, elements, kind }) {
  const { ui, css } = setup[arm], used = new Set();
  for (const element of elements) {
    recipes(caseFile(element, arm), ui, used);
    const about = join(here, "cases", element + ".js");
    if (kind === "run" && existsSync(about)) used.add(about);
  }
  return { used: [...used], all: [...used, css, home, ...files(join(here, "page")), ...files(join(here, "lib")), ...arm === "kit" ? files(kit) : []] };
}

const entry = ({ arm, elements, kind }) => {
  const page = JSON.stringify(join(here, "page", setup[arm].page)), css = `import ${JSON.stringify(setup[arm].css)};\n`;
  const cases = elements.map((element, at) => `import * as case${at} from ${JSON.stringify(caseFile(element, arm))};\n`).join("");
  if (kind === "size") return css + cases + `import { show } from ${page};\n` + (elements.length ? elements.map((_, at) => `show(case${at});\n`).join("") : "show({ default: undefined });\n");
  const about = join(here, "cases", elements[0] + ".js");
  return css + cases + `import * as page from ${page};\nimport { stopwatch } from ${JSON.stringify(join(here, "page/stopwatch.js"))};\n`
    + (existsSync(about) ? `import about from ${JSON.stringify(about)};\n` : "const about = {};\n") + "globalThis.bench = stopwatch(case0, page, about);\n";
};

async function make(job) {
  const { arm } = job, react = arm === "shadcn", out = folder(job), { used } = sources(job);
  const { build } = await load("vite"), plugins = [{
    name: "elements", enforce: "pre",
    async resolveId(id, from) {
      if (id === "entry") return join(here, "page/entry.js");
      // Packages come from the one install, whoever asks for them.
      if (/^[@\w]/.test(id) && from && !from.includes("node_modules") && !alias.some(item => id.startsWith(item.find))) return this.resolve(id, home, { skipSelf: true });
    },
    load(id) { if (id === join(here, "page/entry.js")) return entry(job); },
    transform(code, id) { if (react && id === setup.shadcn.css) return code + used.map(file => `@source ${JSON.stringify(file)};\n`).join(""); },
  }];
  let postcss;
  if (react) plugins.push((await load("@tailwindcss/vite")).default());
  else plugins.push((await load("vite-plugin-solid")).default());
  if (arm === "solidui") {
    const [tailwind, animate, { theme }] = await Promise.all([load("tailwindcss-v3"), load("tailwindcss-animate"), import("../solidui/theme.mjs")]);
    postcss = { plugins: [tailwind.default({ ...theme, content: used, plugins: [animate.default] })] };
  }
  await build({
    root: dirname(home), configFile: false, envDir: false, publicDir: false, logLevel: "warn", plugins, resolve: { alias },
    esbuild: react ? { jsx: "automatic", jsxImportSource: "react" } : undefined, css: { postcss: postcss ?? { plugins: [] } },
    build: {
      outDir: out, emptyOutDir: true, cssCodeSplit: false, modulePreload: false, assetsInlineLimit: 0, reportCompressedSize: false, target: "es2022",
      rollupOptions: { input: "entry", output: { format: "es", inlineDynamicImports: true, entryFileNames: "page.js", assetFileNames: "page[extname]" }, onwarn(warning, next) { if (warning.code !== "MODULE_LEVEL_DIRECTIVE" && warning.code !== "SOURCEMAP_ERROR") next(warning); } },
    },
  });
  writeFileSync(join(out, "index.html"), `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${out.slice(here.length)}</title>`
    + `<style>body{margin:0;font:15px/1.5 system-ui,sans-serif}</style><link rel="stylesheet" href="page.css"><script>${readFileSync(join(here, "page/tasks.js"), "utf8")}</script><script type="module" src="page.js"></script></head><body></body></html>`);
}

/** Makes the pages that are missing or old, a few at a time. Gives [{ ...job, folder, error }]. */
export async function pages(jobs) {
  const todo = [], done = jobs.map(job => {
    const page = { ...job, folder: folder(job), key: stamp(sources(job).all) }, mark = join(page.folder, "made");
    if (!existsSync(mark) || readFileSync(mark, "utf8") !== page.key) todo.push(page);
    return page;
  });
  if (todo.length) tell(`building ${todo.length} page${todo.length > 1 ? "s" : ""}`);
  const next = async () => {
    const worker = fork(fileURLToPath(import.meta.url), ["worker"], { stdio: ["ignore", "ignore", "pipe", "ipc"] });
    let said = "";
    worker.stderr.on("data", text => { said += text; });
    for (let page = todo.shift(); page; page = todo.shift()) {
      const answer = await new Promise(done => {
        const gone = () => done({ error: "the build process ended: " + said.trim().slice(-600) });
        worker.once("exit", gone);
        worker.once("message", message => { worker.off("exit", gone); done(message); });
        worker.send({ ...page, folder: undefined });
      });
      if (answer.error) page.error = answer.error; else writeFileSync(join(page.folder, "made"), page.key);
    }
    worker.kill();
  };
  await Promise.all(Array.from({ length: Math.min(todo.length, availableParallelism()) }, next));
  return done;
}

if (process.argv[2] === "worker" && process.send) process.on("message", async job => {
  mkdirSync(dirname(folder(job)), { recursive: true });
  try { await make(job); process.send({}); }
  catch (error) { process.send({ error: String(error.message ?? error).replace(/\u001b\[\d+m/g, "").slice(0, 1200) }); }
});
