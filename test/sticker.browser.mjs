// A sticker that can be moved: by pointer and by keys, never out of sight, and a finger can still scroll the page over it.
// In Angular also: what a component takes as `title` does not stay on the element as a tooltip.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const box = "position:relative;overflow:hidden;width:300px;height:200px;padding:60px;box-sizing:border-box";
const fixtures = {
  solid: `import { createComponent as c } from "solid-js"; import { insert, render } from "solid-js/web"; import { Sticker } from "./src/index"; window.set = () => {};
    render(() => { const at = document.createElement("div"); at.style.cssText = "${box}"; insert(at, [c(Sticker, { movable: true, "data-testid": "one", children: "New" }), c(Sticker, { movable: true, "aria-hidden": "true", "data-testid": "two", children: "Ornament" })]); return at; }, document.getElementById("app"));`,
  react: `import { createElement as h } from "react"; import { createRoot } from "react-dom/client"; import { Sticker } from "./adapters/react/index"; window.set = () => {};
    createRoot(document.getElementById("app")).render(h("div", { ref: node => node && (node.style.cssText = "${box}") }, h(Sticker, { movable: true, "data-testid": "one" }, "New"), h(Sticker, { movable: true, "aria-hidden": "true", "data-testid": "two" }, "Ornament")));`,
  angular: `import "@angular/compiler"; import { Component, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { Card, Fold, Sticker, TextField } from "./dist/angular/adapters/angular/index.js"; window.set = () => {};
    class App {}
    Component({ selector: "app-root", imports: [Card, Fold, Sticker, TextField], template: '<div style="${box}"><span kitSticker movable data-testid="one">New</span><span kitSticker movable aria-hidden="true" data-testid="two">Ornament</span></div>'
      + '<section kitCard title="Sales">x</section><details kitFold title="More">y</details><kit-text-field label="Name" maxlength="5" autofocus/>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("sticker", fixtures, async (page, where) => {
  const one = page.getByTestId("one"), at = () => one.evaluate(node => [node.style.getPropertyValue("--x"), node.style.getPropertyValue("--y")].map(value => Math.round(parseFloat(value || "0"))));
  const inside = () => one.evaluate(node => { const a = node.getBoundingClientRect(), b = node.parentElement.getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; });
  await one.focus();
  await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown");
  assert.deepEqual(await at(), [8, 16], where + "arrows");
  await page.keyboard.press("Shift+ArrowRight"); assert.deepEqual(await at(), [48, 16], where + "bigger steps");
  for (let i = 0; i < 12; i++) await page.keyboard.press("Shift+ArrowRight");
  assert.ok(await inside(), where + "keys stop at the edge");
  const from = await one.boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await page.mouse.down();
  await page.mouse.move(from.x - 900, from.y - 900, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(260);  // it shrinks back when it is let go
  assert.ok(await inside(), where + "so does the pointer");
  assert.ok((await at())[0] < 0, where + "and it went there");
  assert.equal(await one.evaluate(node => getComputedStyle(node).touchAction), "pan-y", where);
  assert.equal(await page.getByTestId("two").getAttribute("tabindex"), null, where + "an ornament takes no focus");
  if (where.startsWith("angular")) {
    assert.equal(await page.locator("section[title],details[title]").count(), 0, where + "no tooltip out of a title");
    assert.equal(await page.locator(".kit-card h2,.kit-card h3").first().innerText(), "Sales", where);
    assert.deepEqual(await page.getByLabel("Name").evaluate(node => [node.maxLength, node.hasAttribute("autofocus")]), [5, true], where);
  }
});
