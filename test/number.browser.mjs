// NumberField in Solid, React and Angular: typing, units, keys, buttons and dragging the name.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const fixtures = {
  solid: `import { createSignal, createComponent } from "solid-js"; import { render } from "solid-js/web"; import { NumberField } from "./src/index";
    const [value, setValue] = createSignal(12), [unit, setUnit] = createSignal("px"); window.log = []; window.set = setValue;
    render(() => createComponent(NumberField, { label: "Width", min: 0, max: 200, steppers: true, units: ["px", "%"], get unit() { return unit(); }, onUnitChange: next => { window.log.push(["unit", next]); setUnit(next); },
      get value() { return value(); }, onValueChange: next => { window.log.push(["value", next]); setValue(next); }, onValueCommit: next => window.log.push(["commit", next]) }), document.getElementById("app"));`,
  react: `import { createElement, useState } from "react"; import { createRoot } from "react-dom/client"; import { flushSync } from "react-dom"; import { NumberField } from "./adapters/react/index";
    window.log = [];
    function App() { const [value, setValue] = useState(12), [unit, setUnit] = useState("px"); window.set = next => flushSync(() => setValue(next));
      return createElement(NumberField, { label: "Width", min: 0, max: 200, steppers: true, units: ["px", "%"], unit, onUnitChange: next => { window.log.push(["unit", next]); setUnit(next); },
        value, onValueChange: next => { window.log.push(["value", next]); setValue(next); }, onValueCommit: next => window.log.push(["commit", next]) }); }
    createRoot(document.getElementById("app")).render(createElement(App));`,
  angular: `import "@angular/compiler"; import { ChangeDetectorRef, Component, inject, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { NumberField } from "./dist/angular/adapters/angular/index.js";
    window.log = [];
    class App { value = 12; unit = "px"; units = ["px", "%"]; constructor() { const changes = inject(ChangeDetectorRef); window.set = next => { this.value = next; changes.detectChanges(); }; }
      say(what, next) { window.log.push([what, next]); if (what !== "commit") this[what] = next; } }
    Component({ selector: "app-root", imports: [NumberField], template: '<kit-number-field label="Width" [min]="0" [max]="200" steppers [units]="units" [unit]="unit" (unitChange)="say(\\'unit\\', $event)" [value]="value" (valueChange)="say(\\'value\\', $event)" (valueCommit)="say(\\'commit\\', $event)"/>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("number", fixtures, async (page, where) => {
  const input = page.getByRole("spinbutton", { name: "Width" }), unit = page.getByRole("combobox", { name: "Unit" });
  const value = () => input.inputValue(), settled = () => page.evaluate(() => new Promise(done => setTimeout(done, 50)));
  const log = () => page.evaluate(() => window.log.splice(0));
  const is = async (expected, why) => { await settled(); assert.equal(await value(), expected, where + why); };

  await is("12", "starts");
  await input.fill("20"); await input.press("Enter");
  await is("20", "typed");
  assert.deepEqual(await log(), [["value", 20], ["commit", 20]], where + "one change and one commit");
  await input.fill("50%"); await input.press("Enter");
  await is("50", "typed with a unit");
  assert.equal(await unit.inputValue(), "%", where);
  await input.press("ArrowUp"); await is("51", "up");
  await input.press("Shift+ArrowUp"); await is("61", "ten up");
  await input.evaluate(node => { for (const key of ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown"]) node.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  await is("61", "keys that come before a render all count");
  await input.evaluate(node => { for (const key of ["ArrowUp", "ArrowUp"]) node.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  await is("63", "two keys, two steps"); await input.press("ArrowDown"); await input.press("ArrowDown");
  await input.press("Alt+ArrowDown"); await is("60.9", "a tenth down");
  await input.press("PageDown"); await is("50.9", "page down");
  await input.press("End"); await is("200", "the maximum");
  await input.press("ArrowUp"); await is("200", "not past it");
  await input.press("Home"); await is("0", "the minimum");
  await input.fill("999"); await input.press("Tab"); await is("200", "kept within on blur");
  await input.fill("nonsense"); await input.press("Tab"); await is("200", "what is not a number is dropped");
  await input.fill("7"); await input.press("Escape"); await is("200", "Escape drops the draft");
  await input.fill("1,5"); await input.press("Enter"); await is("1.5", "a decimal comma");
  await input.fill(""); await input.press("Enter"); await is("", "empty");
  await page.getByRole("button", { name: "Increase" }).click(); await is("1", "a step from nothing");
  await page.evaluate(() => window.set(100)); await is("100", "the owner's value");
  await unit.focus(); await unit.selectOption("px"); await settled();
  assert.equal(await unit.evaluate(node => node === document.activeElement), true, where + "the unit list keeps the focus");
  assert.equal(await input.getAttribute("aria-valuetext"), "100px", where);
  await log();
  const name = page.locator(".kit-field-label"), box = await name.boundingBox();
  await page.mouse.move(box.x + 5, box.y + box.height / 2); await page.mouse.down();
  await page.mouse.move(box.x + 35, box.y + box.height / 2, { steps: 6 }); await page.mouse.up();
  await is("130", "dragged by its name");
  const said = await log();
  assert.deepEqual(said.filter(([what]) => what === "commit"), [["commit", 130]], where + "a drag is one commit");
  await name.click(); await settled();
  assert.equal(await input.evaluate(node => node === document.activeElement), true, where + "a click on the name focuses");
});
