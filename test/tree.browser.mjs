// Tree in Solid, React and Angular: opening, one and many chosen, keys, typing a name, ten thousand rows.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const data = `const page = { id: "page", label: "Page", children: [
  { id: "head", label: "Header", children: [{ id: "logo", label: "Logo" }, { id: "menu", label: "Menu" }] },
  { id: "hero", label: "Hero" }, { id: "locked", label: "Locked", disabled: true }, { id: "footer", label: "Footer" }] };
  const items = [page], many = Array.from({ length: 10000 }, (_, i) => ({ id: "row" + i, label: "Row " + i }));
  window.log = []; window.set = () => {};`;
const fixtures = {
  solid: `import { createSignal, createComponent } from "solid-js"; import { render } from "solid-js/web"; import { Tree } from "./src/index"; ${data}
    const [one, setOne] = createSignal("hero"), [some, setSome] = createSignal([]);
    render(() => [createComponent(Tree, { label: "Layers", items, defaultExpanded: ["page"], get selected() { return one(); }, onSelectedChange: next => { window.log.push(["one", next]); setOne(next); }, onActivate: item => window.log.push(["open", item.id]) }),
      createComponent(Tree, { label: "Several", items, defaultExpanded: ["page"], get selected() { return some(); }, onSelectedChange: next => { window.log.push(["some", next]); setSome(next); } }),
      createComponent(Tree, { label: "Long", items: many, height: "200px" })], document.getElementById("app"));`,
  react: `import { createElement as h, useState } from "react"; import { createRoot } from "react-dom/client"; import { Tree } from "./adapters/react/index"; ${data}
    function App() { const [one, setOne] = useState("hero"), [some, setSome] = useState([]);
      return [h(Tree, { key: 1, label: "Layers", items, defaultExpanded: ["page"], selected: one, onSelectedChange: next => { window.log.push(["one", next]); setOne(next); }, onActivate: item => window.log.push(["open", item.id]) }),
        h(Tree, { key: 2, label: "Several", items, defaultExpanded: ["page"], selected: some, onSelectedChange: next => { window.log.push(["some", next]); setSome(next); } }),
        h(Tree, { key: 3, label: "Long", items: many, height: "200px" })]; }
    createRoot(document.getElementById("app")).render(h(App));`,
  angular: `import "@angular/compiler"; import { Component, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { Tree } from "./dist/angular/adapters/angular/index.js"; ${data}
    class App { items = items; many = many; start = ["page"]; one = "hero"; some = [];
      say(what, next) { window.log.push([what, next]); if (what !== "open") this[what] = next; } }
    Component({ selector: "app-root", imports: [Tree], template: '<kit-tree label="Layers" [items]="items" [defaultExpanded]="start" [selected]="one" (selectedChange)="say(\\'one\\', $event)" (activate)="say(\\'open\\', $event.id)"/>'
      + '<kit-tree label="Several" [items]="items" [defaultExpanded]="start" [selected]="some" (selectedChange)="say(\\'some\\', $event)"/><kit-tree label="Long" [items]="many" height="200px"/>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("tree", fixtures, async (page, where, screen) => {
  const layers = page.getByRole("tree", { name: "Layers" }), several = page.getByRole("tree", { name: "Several" }), long = page.getByRole("tree", { name: "Long" });
  const settled = () => page.evaluate(() => new Promise(done => setTimeout(done, 80)));
  const row = (tree, name) => tree.getByRole("treeitem", { name, exact: true });
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute("data-id"));
  const chosen = tree => tree.locator("[aria-selected=true]").evaluateAll(rows => rows.map(node => node.dataset.id));
  const log = () => page.evaluate(() => window.log.splice(0));

  assert.equal(await layers.getByRole("treeitem").count(), 5, where + "one branch open");
  assert.deepEqual(await chosen(layers), ["hero"], where);
  assert.deepEqual(await layers.locator("[tabindex='0']").evaluateAll(rows => rows.map(node => node.dataset.id)), ["hero"], where + "one tab stop");
  assert.equal(await row(layers, "Header").getAttribute("aria-level"), "2", where);
  assert.equal(await row(layers, "Header").getAttribute("aria-expanded"), "false", where);
  await row(layers, "Header").locator(".kit-tree-twist").click(); await settled();
  assert.equal(await layers.getByRole("treeitem").count(), 7, where + "opened by the arrow");
  assert.deepEqual(await chosen(layers), ["hero"], where + "opening does not choose");
  await row(layers, "Logo").click(); await settled();
  assert.deepEqual(await chosen(layers), ["logo"], where + "chosen by a click");
  await page.keyboard.press("ArrowDown"); assert.equal(await focused(), "menu", where);
  await page.keyboard.press("ArrowLeft"); assert.equal(await focused(), "head", where + "left goes to the parent");
  await page.keyboard.press("ArrowLeft"); await settled(); assert.equal(await layers.getByRole("treeitem").count(), 5, where + "left closes");
  await page.keyboard.press("ArrowRight"); await settled(); assert.equal(await layers.getByRole("treeitem").count(), 7, where + "right opens");
  await page.keyboard.press("ArrowRight"); assert.equal(await focused(), "logo", where + "right goes in");
  await page.keyboard.press("End"); assert.equal(await focused(), "footer", where);
  await page.keyboard.press("Home"); assert.equal(await focused(), "page", where);
  await page.keyboard.type("fo"); assert.equal(await focused(), "footer", where + "typed name");
  await log(); await page.keyboard.press("Enter"); await settled();
  assert.deepEqual(await log(), [["one", "footer"], ["open", "footer"]], where + "Enter chooses and opens");
  await row(layers, "Locked").click({ force: true }); await settled();
  assert.deepEqual(await chosen(layers), ["footer"], where + "a disabled row stays unchosen");
  await row(layers, "Hero").dblclick(); await settled();
  assert.deepEqual(await log(), [["one", "hero"], ["open", "hero"]], where + "a double click chooses once and opens");

  await row(several, "Hero").click(); await settled();
  if (screen === "desktop") {
    await row(several, "Footer").click({ modifiers: ["Control"] }); await settled();
    assert.deepEqual(await chosen(several), ["hero", "footer"], where + "Ctrl adds");
    await row(several, "Footer").click({ modifiers: ["Control"] }); await settled();
    await row(several, "Page").click({ modifiers: ["Shift"] }); await settled();
    assert.deepEqual(await chosen(several), ["page", "head", "hero", "footer"], where + "Shift takes the range from the last one clicked, without the disabled");
    await page.keyboard.press("Shift+ArrowDown"); await settled();
    assert.deepEqual(await chosen(several), ["head", "hero", "footer"], where + "Shift and an arrow moves the end of the range");
    await page.keyboard.press("Control+a"); await settled();
    assert.deepEqual(await chosen(several), ["page", "head", "hero", "footer"], where + "all but the disabled");
    await page.keyboard.press(" "); await settled();
    assert.equal((await chosen(several)).length, 3, where + "Space takes one back");
  }
  assert.equal(await several.getAttribute("aria-multiselectable"), "true", where);

  assert.ok(await long.getByRole("treeitem").count() < 40, where + "only rows in view");
  await row(long, "Row 0").click(); await page.keyboard.press("End"); await settled(); await settled();
  assert.equal(await focused(), "row9999", where + "End in a long tree");
  await page.keyboard.press("ArrowUp"); assert.equal(await focused(), "row9998", where);
  assert.ok(await long.getByRole("treeitem").count() < 40, where);
  await long.evaluate(node => { node.scrollTop = 0; }); await settled();
  assert.equal(await long.locator("[tabindex='0']").count(), 1, where + "there is still a tab stop after scrolling away");
  if (screen === "phone") assert.ok((await row(layers, "Hero").boundingBox()).height >= 44, where + "rows are big enough to touch");
});
