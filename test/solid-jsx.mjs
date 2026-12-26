// How esbuild compiles Solid's JSX in frameworks.mjs. The twin for Solid 2 is solid2/tools/solid-jsx.mjs.
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { transform } from "esbuild";

const require = createRequire(import.meta.url), solidPreset = require.resolve("babel-preset-solid", { paths: [require.resolve("vite-plugin-solid")] });
export const conditions = [];
export const solidJsx = { name: "solid-jsx", setup(run) {
  run.onLoad({ filter: /\.tsx$/ }, async ({ path }) => {
    const { transformAsync } = require("@babel/core");
    const jsx = (await transform(await readFile(path, "utf8"), { loader: "tsx", jsx: "preserve" })).code;
    return { loader: "js", contents: (await transformAsync(jsx, { filename: path + ".jsx", babelrc: false, configFile: false, presets: [solidPreset] })).code };
  });
} };
