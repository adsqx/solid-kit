import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { drawn } from "../src/coins.ts";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");

test("every coin said to have a mark has a file, and the files are plain pictures", () => {
  const files = readdirSync(new URL("../coins/", import.meta.url)).filter(name => name.endsWith(".svg"));
  assert.deepEqual(files.map(name => name.slice(0, -4)).sort(), [...drawn].sort());
  for (const name of files) {
    const svg = read("coins/" + name);
    assert.match(svg, /^<svg[^>]*viewBox/, name);
    assert.doesNotMatch(svg, /<script|\bon\w+=|<image|foreignObject|href=/i, name);
  }
});

test("the styles need nothing from the page that tokens.css does not list", () => {
  const css = readdirSync(new URL("../src/", import.meta.url)).filter(name => name.endsWith(".css") && !["tokens.css", "skins.css"].includes(name)).map(name => read("src/" + name)).join("\n"), tokens = read("src/tokens.css");
  const own = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1])), given = new Set(["--columns", "--at", "--lines", "--size", "--zero", ...own]);
  const missing = [...css.matchAll(/var\((--[\w-]+)\)/g)].map(m => m[1]).filter(name => !given.has(name) && !name.startsWith("--kit-") && !tokens.includes(name + ":"));
  assert.deepEqual([...new Set(missing)], []);
  const light = tokens.slice(tokens.indexOf("[data-theme=light]")), names = text => new Set([...text.matchAll(/(--[\w-]+):/g)].map(m => m[1]));
  assert.deepEqual([...names(tokens.slice(0, tokens.indexOf("[data-theme=light]")))].filter(name => !names(light).has(name)), ["--card-corner"]);
  assert.doesNotMatch(css, /#app/);
});

test("each module brings its own styles, and asks for no animation that is defined elsewhere", () => {
  const files = readdirSync(new URL("../src/", import.meta.url)), css = files.filter(name => name.endsWith(".css"));
  const made = new Map(css.flatMap(name => [...read("src/" + name).matchAll(/@keyframes ([\w-]+)/g)].map(match => [match[1], name])));
  const imports = name => [...read("src/" + name).matchAll(/from "\.\/([\w-]+)"|import "\.\/([\w-]+\.css)"/g)].map(match => match[2] ?? ["tsx", "ts"].map(end => match[1] + "." + end).find(file => files.includes(file)));
  const reach = (name, seen = new Set()) => { if (!name || seen.has(name)) return seen; seen.add(name); if (!name.endsWith(".css")) for (const next of imports(name)) reach(next, seen); return seen; };
  for (const sheet of css) for (const [, name] of read("src/" + sheet).matchAll(/animation(?:-name)?:([\w-]+)/g)) {
    if (name === "none" || made.get(name) === sheet) continue;
    assert.ok(made.has(name), `${sheet}: nobody defines ${name}`);
    for (const user of files.filter(file => file.endsWith(".tsx") && file !== "index.tsx" && imports(file).includes(sheet))) assert.ok(reach(user).has(made.get(name)), `${user} uses ${name} but does not load ${made.get(name)}`);
  }
});

test("a skin changes only variables that the kit reads", () => {
  const used = readdirSync(new URL("../src/", import.meta.url)).filter(name => name.endsWith(".css") && name !== "skins.css").map(name => read("src/" + name)).join("\n");
  for (const [, name] of read("src/skins.css").matchAll(/[;{\s](--[\w-]+):/g)) assert.ok(used.includes(`var(${name}`) || used.includes(name + ":"), name);
});

test("the documents name every block and only variables that exist, and their examples compile", async () => {
  const documents = ["README.md", "CUSTOMIZATION.md"].map(read), text = documents.join("\n"), styles = readdirSync(new URL("../src/", import.meta.url)).filter(name => name.endsWith(".css")).map(name => read("src/" + name)).join("\n");
  for (const [name] of text.matchAll(/--kit-[a-z-]*[a-z]/g)) assert.ok(styles.includes(`var(${name}`), name);
  const blocks = [...read("src/index.tsx").matchAll(/export \{([^}]+)\} from/g)].flatMap(match => match[1].split(",").map(name => name.trim())).filter(name => /^[A-Z]/.test(name));
  assert.deepEqual(blocks.filter(name => name !== "Toast" && !text.includes("`" + name + "`") && !text.includes("`<" + name)), []);
  const { default: ts } = await import("typescript"), folder = new URL("./", import.meta.url).pathname, files = new Map([[folder + "examples/chat-maker.d.ts", `declare module "@adsq/chat-maker-solid" {
    export const ChatMaker: (props: { class?: string; fieldModes?: object; template: (message: any) => import("solid-js").JSX.Element }) => import("solid-js").JSX.Element;
    export const MessageField: (props: { message: unknown; path: string }) => import("solid-js").JSX.Element; }`]]);
  for (const [index, [, code]] of [...text.matchAll(/```tsx\n([\s\S]*?)```/g)].entries()) files.set(`${folder}examples/${index}.tsx`, code);
  assert.ok(files.size > 5);
  const options = { ...ts.parseJsonConfigFileContent(ts.parseConfigFileTextToJson("tsconfig.json", read("tsconfig.json")).config, ts.sys, folder + "..").options, types: [], baseUrl: folder + "..", paths: { "@adsq/solid-kit": ["src/index.tsx"], "@adsq/solid-kit/*.css": ["src/*.css"] } };
  const host = ts.createCompilerHost(options), exists = host.fileExists, load = host.readFile, source = host.getSourceFile;
  host.fileExists = name => files.has(name) || exists(name); host.readFile = name => files.get(name) ?? load(name);
  host.getSourceFile = (name, ...rest) => files.has(name) ? ts.createSourceFile(name, files.get(name), ...rest) : source(name, ...rest);
  const program = ts.createProgram([...files.keys()], options, host);
  // The whole program, so the source of the kit too: here without the types of Vite, as in a page that has none.
  assert.deepEqual(program.getSourceFiles().filter(file => !file.fileName.includes("node_modules")).map(file => file.fileName).flatMap(name => [...program.getSemanticDiagnostics(program.getSourceFile(name)), ...program.getSyntacticDiagnostics(program.getSourceFile(name))]).map(error => error.file?.fileName + ": " + ts.flattenDiagnosticMessageText(error.messageText, "\n")), []);
});
