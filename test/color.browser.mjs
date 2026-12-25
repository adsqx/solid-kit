// ColorField in Solid, React and Angular: typed colours, the picker with mouse and keys, opacity and swatches.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const fixtures = {
  solid: `import { createSignal, createComponent } from "solid-js"; import { render } from "solid-js/web"; import { ColorField } from "./src/index";
    const [value, setValue] = createSignal("#ff0000"); window.log = []; window.set = setValue;
    render(() => createComponent(ColorField, { label: "Fill", swatches: ["#336699"], get value() { return value(); }, onValueChange: next => setValue(next), onValueCommit: next => window.log.push(next) }), document.getElementById("app"));`,
  react: `import { createElement, useState } from "react"; import { createRoot } from "react-dom/client"; import { flushSync } from "react-dom"; import { ColorField } from "./adapters/react/index";
    window.log = [];
    function App() { const [value, setValue] = useState("#ff0000"); window.set = next => flushSync(() => setValue(next));
      return createElement(ColorField, { label: "Fill", swatches: ["#336699"], value, onValueChange: setValue, onValueCommit: next => window.log.push(next) }); }
    createRoot(document.getElementById("app")).render(createElement(App));`,
  angular: `import "@angular/compiler"; import { ChangeDetectorRef, Component, inject, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { ColorField } from "./dist/angular/adapters/angular/index.js";
    window.log = [];
    class App { value = "#ff0000"; swatches = ["#336699"]; constructor() { const changes = inject(ChangeDetectorRef); window.set = next => { this.value = next; changes.detectChanges(); }; }
      commit(next) { window.log.push(next); } }
    Component({ selector: "app-root", imports: [ColorField], template: '<kit-color-field label="Fill" [swatches]="swatches" [value]="value" (valueChange)="value = $event" (valueCommit)="commit($event)"/>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("color", fixtures, async (page, where, screen) => {
  const input = page.getByRole("textbox", { name: "Fill" }), pick = page.getByRole("button", { name: "Pick a colour" });
  const settled = () => page.evaluate(() => new Promise(done => setTimeout(done, 80)));
  const is = async (expected, why) => { await settled(); assert.equal(await input.inputValue(), expected, where + why); };
  const log = () => page.evaluate(() => window.log.splice(0));

  await is("#ff0000", "starts");
  await input.fill("336699"); await input.press("Enter"); await is("#336699", "hex without #");
  await input.fill("rebeccapurple"); await input.press("Enter"); await is("rebeccapurple", "a name is kept");
  await input.fill("rgb(0 128 0 / 50%)"); await input.press("Tab"); await is("rgb(0 128 0 / 50%)", "rgb is kept");
  await input.fill("no colour"); await input.press("Tab"); await is("rgb(0 128 0 / 50%)", "what is no colour is dropped");
  await page.evaluate(() => window.set("#ff0000")); await log();

  await pick.click(); await settled();
  const area = page.getByRole("slider", { name: "Saturation and brightness" }), hue = page.getByRole("slider", { name: "Hue" }), opacity = page.getByRole("slider", { name: "Opacity" });
  assert.equal(await area.evaluate(node => node === document.activeElement), true, where + "the square has the focus");
  await area.press("ArrowDown"); await area.press("Shift+ArrowDown"); await is("#e30000", "darker by keys");
  await area.press("Shift+ArrowLeft"); await is("#e31717", "less saturated");
  const box = await area.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width + 40, box.y - 40, { steps: 3 }); await page.mouse.up();
  await is("#ff0000", "dragged past the corner");
  assert.equal((await log()).at(-1), "#ff0000", where + "committed");
  await hue.fill("240"); await is("#0000ff", "hue");
  await opacity.fill("50"); await is("#0000ff80", "opacity");
  // Grey keeps the hue it had.
  await area.press("Home"); await is("#ffffff80", "no saturation");
  assert.equal(await hue.inputValue(), "240", where + "the hue stays");
  await page.getByRole("button", { name: "#336699" }).click(); await is("#336699", "a swatch");
  if (screen === "desktop") {
    const panel = await page.locator(".kit-color").boundingBox();
    assert.ok(panel.width >= 200 && panel.x >= 0, where + "the picker has room");
  }
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/color-open-${where.split(" ")[0]}-${screen}.png` });
  await page.keyboard.press("Escape"); await settled();
  assert.equal(await area.isVisible(), false, where + "Escape closes the picker");
});
