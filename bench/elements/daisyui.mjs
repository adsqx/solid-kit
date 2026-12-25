#!/usr/bin/env node
// npm install --prefix /tmp/daisy daisyui@5.8.3 && node daisyui.mjs /tmp/daisy/node_modules/daisyui/index.js
// CSS of the same 23 elements in daisyUI, which has classes and no script: only the classes a page names, minified and gzipped.
import { createRequire } from "node:module";
import { gzipSync } from "node:zlib";
import { fileURLToPath, pathToFileURL } from "node:url";

const base = fileURLToPath(new URL("../dashboards/", import.meta.url)), require = createRequire(base);
const { compile, optimize } = await import(pathToFileURL(require.resolve("@tailwindcss/node").replace("index.js", "index.mjs")));
const used = `collapse collapse-title collapse-content avatar rounded-full badge badge-soft btn btn-primary btn-ghost card card-body card-title card-actions checkbox input menu dropdown
  dropdown-content modal modal-box modal-action modal-backdrop progress radio select divider skeleton toggle table tabs tab tab-active tab-content fieldset fieldset-legend label textarea tooltip flex grid gap-2`.split(/\s+/);
const two = "light --default, dark --prefersdark";
for (const [name, themes, classes] of [["bare", two, []], ["23 elements, 2 themes", two, used], ["23 elements, 9 themes", two + ", corporate, retro, cyberpunk, business, luxury, nord, sunset", used]]) {
  const sheet = await compile(`@import "tailwindcss";\n@plugin "${process.argv[2]}" { themes: ${themes}; logs: false; }`, { base, onDependency() {} });
  console.log(name, gzipSync(optimize(sheet.build(classes), { minify: true }).code, { level: 9 }).length);
}
