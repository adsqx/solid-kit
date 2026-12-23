import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import assert from "node:assert/strict";

export const dir = fileURLToPath(new URL(".", import.meta.url));
export async function bundle(contents, options = {}) {
  const result = await build({
    absWorkingDir: dir, stdin: { contents, loader: "tsx", resolveDir: dir },
    bundle: true, write: false, metafile: true, outdir: "out", target: "es2022",
    jsx: "automatic", jsxImportSource: "react",
    define: { "process.env.NODE_ENV": '"production"' }, ...options,
  });
  const deps = Object.keys(result.metafile.inputs);
  assert(!deps.some(path => /node_modules\/(solid-js|@angular)\//.test(path)), "React loaded a different framework");
  return result.outputFiles;
}
