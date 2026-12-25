// The same steps, fed to Trace in Solid, React and Angular: what opens by itself, what the reader's own folding does,
// approvals, sources and links that must not become links. Run after `npm run build:angular`.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";
import { chromium, devices } from "playwright";

const root = fileURLToPath(new URL("../", import.meta.url)), require = createRequire(root + "package.json");
const solidPreset = require.resolve("babel-preset-solid", { paths: [require.resolve("vite-plugin-solid")] });
const solidJsx = { name: "solid-jsx", setup(run) {
  run.onLoad({ filter: /\.tsx$/ }, async ({ path }) => {
    const { transformAsync } = require("@babel/core");
    const jsx = (await transform(await readFile(path, "utf8"), { loader: "tsx", jsx: "preserve" })).code;
    return { loader: "js", contents: (await transformAsync(jsx, { filename: path + ".jsx", babelrc: false, configFile: false, presets: [solidPreset] })).code };
  });
} };

const fixtures = {
  solid: `import { createSignal, createComponent } from "solid-js"; import { render } from "solid-js/web"; import { Trace } from "./src/index";
    const [steps, set] = createSignal([]); window.set = set; window.approved = [];
    render(() => createComponent(Trace, { get steps() { return steps(); }, onApprove: (id, ok) => window.approved.push([id, ok]) }), document.getElementById("app"));`,
  react: `import { createElement, useState } from "react"; import { createRoot } from "react-dom/client"; import { flushSync } from "react-dom"; import { Trace } from "./adapters/react/index";
    window.approved = [];
    function App() { const [steps, set] = useState([]); window.set = next => flushSync(() => set(next)); return createElement(Trace, { steps, onApprove: (id, ok) => window.approved.push([id, ok]) }); }
    createRoot(document.getElementById("app")).render(createElement(App));`,
  angular: `import "@angular/compiler"; import { ChangeDetectorRef, Component, inject, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { Trace } from "./dist/angular/adapters/angular/index.js";
    window.approved = [];
    class App { steps = []; constructor() { const changes = inject(ChangeDetectorRef); window.set = next => { this.steps = next; changes.detectChanges(); }; }
      approve(event) { window.approved.push([event.id, event.approved]); } }
    Component({ selector: "app-root", imports: [Trace], template: '<kit-trace [steps]="steps" (approve)="approve($event)"/>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
try {
  for (const [framework, code] of Object.entries(fixtures)) {
    const { outputFiles } = await build({
      stdin: { contents: code, resolveDir: root, sourcefile: framework + "-fixture.tsx", loader: "tsx" },
      bundle: true, write: false, outdir: "out", format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' },
      plugins: framework === "solid" ? [solidJsx] : [], logLevel: "warning",
    });
    const styles = await build({ entryPoints: [root + (framework === "angular" ? "adapters/angular/styles.css" : "src/tokens.css")], bundle: true, write: false });
    const script = outputFiles.find(file => file.path.endsWith(".js")).text;
    const css = (await readFile(root + "src/tokens.css", "utf8")) + styles.outputFiles[0].text + (outputFiles.find(file => file.path.endsWith(".css"))?.text ?? "");
    for (const [screen, options] of [["desktop", { viewport: { width: 900, height: 900 } }], ["phone", devices["Pixel 7"]]]) {
      const where = framework + " " + screen + ": ", context = await browser.newContext(options), page = await context.newPage(), errors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => message.type() === "error" && errors.push(message.text()));
      await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}\nbody{background:var(--background);color:var(--ink);font:15px system-ui;padding:1rem}</style><div id="app"></div><app-root></app-root>`);
      await page.addScriptTag({ content: script });
      await page.waitForFunction(() => window.set);
      const set = steps => page.evaluate(([list]) => window.set(list.map(step => ({ ...step, startedAt: step.age === undefined ? step.startedAt : Date.now() - step.age }))), [steps]);
      const trace = page.locator("details.kit-trace"), open = () => trace.evaluate(node => node.open), head = trace.locator(":scope > summary");
      const step = kind => trace.locator(`li[data-kind=${kind}]`).first(), stepOpen = kind => step(kind).locator("details").first().evaluate(node => node.open);
      const settled = () => page.evaluate(() => new Promise(done => setTimeout(done, 60)));
      const think = { id: "r", kind: "reasoning", title: "Reasoning", status: "running", detail: "Looking at the orders.", age: 2500 };
      const thought = { id: "r", kind: "reasoning", title: "Reasoning", status: "done", detail: "Looking at the orders.", startedAt: Date.now() - 5200, endedAt: Date.now() - 1000 };

      await set([think]); await settled();
      assert.equal(await open(), true, where + "opens while it streams");
      assert.match(await head.innerText(), /Thinking/, where);
      assert.equal(await stepOpen("reasoning"), true, where + "reasoning is open");
      assert.match(await step("reasoning").locator("summary small").innerText(), /^[23] s$/, where + "the clock");
      await page.waitForTimeout(1100);
      assert.match(await step("reasoning").locator("summary small").innerText(), /^[34] s$/, where + "the clock goes on");

      await set([thought]); await settled();
      assert.equal(await open(), false, where + "folds when done");
      assert.match(await head.innerText(), /Thought for 4\.2 s/, where);
      await set([think]); await settled();
      assert.equal(await open(), true, where + "opens again");

      await head.click(); await settled();
      assert.equal(await open(), false, where + "the reader folds it");
      await set([{ ...think, detail: "Looking at the orders. And the payments." }]); await settled();
      assert.equal(await open(), false, where + "and it stays folded");
      await head.focus(); await page.keyboard.press("Enter"); await settled();
      assert.equal(await open(), true, where + "the keyboard opens it");
      await set([thought]); await settled();
      assert.equal(await open(), true, where + "what the reader opened stays open");

      await set([thought,
        { id: "s", kind: "search", title: "Search the docs", status: "done", children: [
          { id: "a", kind: "source", title: "Guide", status: "done", url: "https://example.com/guide" },
          { id: "b", kind: "source", title: "Not a link", status: "done", url: "java\tscript:alert(1)" }] },
        { id: "t", kind: "task", title: "Change the files", status: "running", children: [
          { id: "t1", kind: "tool", title: "read_file", status: "done", input: { path: "a.ts" }, output: "ok" },
          { id: "t2", kind: "tool", title: "delete_file", status: "approval", detail: "Delete a.ts?", input: { path: "a.ts" } }] },
        { id: "x", kind: "tool", title: "deploy", status: "error", detail: "Exit code 1" }]);
      await settled();
      assert.match(await head.innerText(), /delete_file/, where + "the head names what waits");
      await step("search").locator("summary").click(); await settled();
      assert.equal(await step("search").locator("a").count(), 1, where + "one safe link");
      assert.equal(await step("search").locator("a").getAttribute("href"), "https://example.com/guide", where);
      assert.match(await step("search").innerText(), /Sources: 2[\s\S]*Not a link/, where);
      await step("task").locator("summary").first().click(); await settled();
      const waiting = step("task").locator("li[data-state=approval]");
      assert.equal(await waiting.locator("details").evaluate(node => node.open), true, where + "an approval is open");
      assert.match(await waiting.innerText(), /Delete a\.ts\?[\s\S]*"path": "a\.ts"/, where);
      await waiting.getByRole("button", { name: "Approve" }).click();
      await waiting.getByRole("button", { name: "Deny" }).click();
      assert.deepEqual(await page.evaluate(() => window.approved), [["t2", true], ["t2", false]], where);
      const failed = trace.locator("li[data-state=error]");
      assert.equal(await failed.locator("details").evaluate(node => node.open), true, where + "an error is open");
      assert.match(await failed.innerText(), /Exit code 1/, where);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, where + "nothing is wider than the screen");
      if (process.env.TRACE_SHOTS) await page.screenshot({ path: `${process.env.TRACE_SHOTS}/trace-${framework}-${screen}.png`, fullPage: true });
      assert.deepEqual(errors, [], where);
      await context.close();
    }
    console.log(framework + ": trace passed on a desktop and a phone");
  }
} finally { await browser.close(); }
