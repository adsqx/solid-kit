// The twin of test/solid-jsx.mjs, for Solid 2.
import { readFile } from "node:fs/promises";
import { transform } from "esbuild";
import { transformAsync } from "@solidjs/compiler";

export const conditions = ["solid-2"];
export const solidJsx = { name: "solid-jsx", setup(run) {
  run.onLoad({ filter: /\.tsx$/ }, async ({ path }) => {
    const jsx = (await transform(await readFile(path, "utf8"), { loader: "tsx", jsx: "preserve" })).code;
    return { loader: "js", contents: (await transformAsync(jsx, { filename: path + ".jsx" })).code };
  });
} };
