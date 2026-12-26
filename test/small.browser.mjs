// Small things in Solid, React and Angular: a NumberField without onValueCommit, letters of a name, the line of the period before,
// options in named groups, a toast over an open window.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const data = `const now = [[0, 10], [10, 20], [20, 30]].map(([time, value]) => ({ time, value })), before = [[-30, 5], [-20, 12], [-10, 60]].map(([time, value]) => ({ time, value })), items = [["a", "Alpha", "One"], ["b", "Beta", "Two"], ["c", "Gamma", "One"]].map(([value, label, group]) => ({ value, label, group })); window.picked = [];`;
const fixtures = {
  solid: `import { createComponent as c, createSignal } from "solid-js"; import { render } from "solid-js/web"; import { Avatar, Command, Dialog, KitButton, LineChart, NumberField, Toaster, toast } from "./src/index"; ${data}
    const [value, setValue] = createSignal(12), [open, setOpen] = createSignal(false); window.set = setOpen; window.toast = toast; window.offer = () => toast("Moved", { actions: close => c(KitButton, { look: "quiet", children: "Undo", onClick: () => { window.picked.push("undo"); close(); } }) });
    render(() => [c(NumberField, { label: "Width", min: 0, max: 200, steppers: true, get value() { return value(); }, onValueChange: setValue }), c(Avatar, { name: "Noor van Haddad" }), c(Avatar, { name: "Atlas" }),
      c(LineChart, { label: "Sales", points: now, before, beforeLabel: "Last month", format: String }), c(LineChart, { label: "Nothing", points: [], format: String }), c(Command, { label: "Go to", items, onSelect: item => window.picked.push(item.value) }),
      c(Dialog, { title: "Window", get open() { return open(); }, onOpenChange: setOpen, onClose: () => setOpen(false), children: "Inside" }), c(Toaster, { time: 0 })], document.getElementById("app"));`,
  react: `import { createElement as h, useState } from "react"; import { createRoot } from "react-dom/client"; import { flushSync } from "react-dom"; import { Avatar, Command, Dialog, KitButton, LineChart, NumberField, Toaster, toast } from "./adapters/react/index"; ${data}
    function App() { const [value, setValue] = useState(12), [open, setOpen] = useState(false); window.set = next => flushSync(() => setOpen(next)); window.toast = toast; window.offer = () => toast("Moved", { actions: close => h(KitButton, { look: "quiet", onClick: () => { window.picked.push("undo"); close(); } }, "Undo") });
      return [h(NumberField, { key: 1, label: "Width", min: 0, max: 200, steppers: true, value, onValueChange: setValue }), h(Avatar, { key: 2, name: "Noor van Haddad" }), h(Avatar, { key: 3, name: "Atlas" }),
        h(LineChart, { key: 4, label: "Sales", points: now, before, beforeLabel: "Last month", format: String }), h(LineChart, { key: 5, label: "Nothing", points: [], format: String }), h(Command, { key: 6, label: "Go to", items, onSelect: item => window.picked.push(item.value) }),
        h(Dialog, { key: 7, title: "Window", open, onOpenChange: setOpen, onClose: () => setOpen(false) }, "Inside"), h(Toaster, { key: 8, time: 0 })]; }
    createRoot(document.getElementById("app")).render(h(App));`,
  angular: `import "@angular/compiler"; import { ChangeDetectorRef, Component, inject, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { Avatar, Command, Dialog, LineChart, NumberField, Toaster, toast } from "./dist/angular/adapters/angular/index.js"; ${data}
    class App { value = 12; open = false; now = now; before = before; items = items; none = []; picked = window.picked; changes = inject(ChangeDetectorRef); constructor() { window.toast = toast; window.offer = () => toast("Moved", { actions: [{ label: "Undo", run: () => window.picked.push("undo") }] }); window.set = next => { this.open = next; this.changes.markForCheck(); }; } }
    Component({ selector: "app-root", imports: [Avatar, Command, Dialog, LineChart, NumberField, Toaster], template: '<kit-number-field label="Width" [min]="0" [max]="200" steppers [value]="value" (valueChange)="value = $event"/><kit-avatar name="Noor van Haddad"/><kit-avatar name="Atlas"/>'
      + '<kit-line-chart label="Sales" [points]="now" [before]="before" beforeLabel="Last month"/><kit-line-chart label="Nothing" [points]="none"/><kit-command label="Go to" [items]="items" (picked)="picked.push($event.value)"/>'
      + '<kit-dialog title="Window" [open]="open" (openChange)="open = $event">Inside</kit-dialog><kit-toaster [time]="0"/>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("small", fixtures, async (page, where) => {
  const settled = () => page.evaluate(() => new Promise(done => setTimeout(done, 80))), width = page.getByRole("spinbutton", { name: "Width" });
  const is = async (expected, why) => { await settled(); assert.equal(await width.inputValue(), expected, where + why); };
  await width.fill("20"); await width.press("Enter"); await is("20", "typed, with nobody listening for the end");
  await width.fill("30"); await width.blur(); await is("30", "left");
  await width.press("ArrowUp"); await is("31", "a key");
  await page.getByRole("button", { name: "Increase" }).click(); await is("32", "a button");
  await width.press("End"); await is("200", "the end");
  assert.equal(await width.getAttribute("placeholder"), null, where + "no empty placeholder");

  assert.deepEqual(await page.locator(".kit-avatar").allInnerTexts().then(all => all.map(text => text.trim().toUpperCase())), ["NH", "AT"], where);

  const chart = page.getByRole("img", { name: "Sales" }), box = selector => chart.locator(selector).evaluate(path => { const { x, y, width, height } = path.getBBox(); return [x, y, width, height].map(Math.round); });
  const [line, past] = [await box(".kit-line-path"), await box(".kit-line-before")];
  assert.deepEqual([past[0], past[2]], [line[0], line[2]], where + "both periods take the whole width");
  assert.ok(past[1] < line[1] && past[1] >= 12, where + "the scale has room for both");
  await chart.focus(); await chart.press("ArrowRight"); await settled();
  assert.match(await chart.locator(".kit-tip").innerText(), /^30\n[\s\S]*Last month 60$/, where);
  assert.equal(await page.getByRole("img", { name: "Nothing" }).innerText(), "No data yet", where);

  const list = page.getByRole("listbox", { name: "Go to" });
  assert.deepEqual(await list.getByRole("group").evaluateAll(all => all.map(one => one.querySelectorAll("[role=option]").length)), [2, 1], where);
  assert.deepEqual(await list.getByRole("group", { name: "One" }).getByRole("option").allInnerTexts(), ["Alpha", "Gamma"], where + "a group is in one piece");
  assert.doesNotMatch(await list.ariaSnapshot(), /text: One/, where + "the name of a group is read once");
  await page.getByRole("combobox", { name: "Go to" }).press("ArrowDown"); await page.getByRole("combobox", { name: "Go to" }).press("Enter"); await settled();
  assert.deepEqual(await page.evaluate(() => window.picked), ["c"], where + "keys go in the order that is seen");

  await page.evaluate(() => { window.toast("Before"); window.set(true); }); await settled();
  await page.evaluate(() => window.toast("After")); await settled(); await page.waitForTimeout(250);
  const close = page.locator(".kit-toast", { hasText: "After" }).getByRole("button");
  assert.equal(await page.locator("dialog[open] .kit-toaster").count(), 1, where + "the toasts are in the window");
  await close.click({ timeout: 2000 }); await page.waitForTimeout(400);
  assert.equal(await page.locator(".kit-toast").count(), 1, where + "and can be pressed");
  await page.evaluate(() => window.set(false)); await page.waitForTimeout(500);
  assert.deepEqual(await page.locator(".kit-toaster").evaluate(node => [!!node.closest("dialog"), node.matches(":popover-open")]), [false, true], where + "and go home after it");
  await page.locator(".kit-toast").getByRole("button").click({ timeout: 2000 });
  await page.evaluate(() => { window.picked.length = 0; window.offer(); });
  await page.getByRole("button", { name: "Undo" }).click({ timeout: 2000 }); await page.waitForTimeout(400);
  assert.deepEqual([await page.evaluate(() => window.picked), await page.locator(".kit-toast").count()], [["undo"], 0], where + "a button in a toast does its work and closes it");
});
