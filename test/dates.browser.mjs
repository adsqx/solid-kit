// Calendar and DatePicker in Solid, React and Angular: two months, lists of months and years, a range, emptying.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const fixtures = {
  solid: `import { createComponent as c, createSignal } from "solid-js"; import { render } from "solid-js/web"; import { Calendar, DatePicker } from "./src/index"; window.set = () => {}; window.log = [];
    const [day, setDay] = createSignal("2026-03-10"), [range, setRange] = createSignal({});
    render(() => [c(Calendar, { label: "Month", lang: "en-GB", months: 2, jump: true, min: "2025-01-01", max: "2027-12-31", get value() { return day(); }, onValueChange: next => { window.log.push(next); setDay(next); }, renderDay: (day, number) => day === "2026-03-17" ? number + " *" : number }),
      c(DatePicker, { label: "Stay", lang: "en-GB", months: 2, range: true, required: true, placeholder: "Pick dates", min: "2030-03-01", get value() { return range(); }, onValueChange: next => { window.log.push(next); setRange(next); }, onClear: () => setRange({}) })], document.getElementById("app"));`,
  react: `import { createElement as h, useState } from "react"; import { createRoot } from "react-dom/client"; import { Calendar, DatePicker } from "./adapters/react/index"; window.set = () => {}; window.log = [];
    function App() { const [day, setDay] = useState("2026-03-10"), [range, setRange] = useState({});
      return [h(Calendar, { key: 1, label: "Month", lang: "en-GB", months: 2, jump: true, min: "2025-01-01", max: "2027-12-31", value: day, onValueChange: next => { window.log.push(next); setDay(next); }, renderDay: (day, number) => day === "2026-03-17" ? number + " *" : number }),
        h(DatePicker, { key: 2, label: "Stay", lang: "en-GB", months: 2, range: true, required: true, placeholder: "Pick dates", min: "2030-03-01", value: range, onValueChange: next => { window.log.push(next); setRange(next); }, onClear: () => setRange({}) })]; }
    createRoot(document.getElementById("app")).render(h(App));`,
  angular: `import "@angular/compiler"; import { Component, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { Calendar, DatePicker } from "./dist/angular/adapters/angular/index.js"; window.set = () => {}; window.log = [];
    class App { day = "2026-03-10"; range = {}; take(what, next) { window.log.push(next); this[what] = next; } }
    Component({ selector: "app-root", imports: [Calendar, DatePicker], template: '<kit-calendar label="Month" lang="en-GB" months="2" jump min="2025-01-01" max="2027-12-31" [value]="day" [dayTemplate]="mark" (valueChange)="take(\\'day\\', $event)"/><ng-template #mark let-day let-number="number">{{number}}@if (day === \\'2026-03-17\\') { *}</ng-template>'
      + '<kit-date-picker label="Stay" lang="en-GB" months="2" required placeholder="Pick dates" min="2030-03-01" [range]="range" (rangeChange)="take(\\'range\\', $event)" (clear)="range = {}"/>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("dates", fixtures, async (page, where, screen) => {
  const settled = () => page.evaluate(() => new Promise(done => setTimeout(done, 100)));
  const calendar = page.getByRole("group", { name: "Month" }), grids = calendar.getByRole("grid"), log = () => page.evaluate(() => window.log.splice(0));
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute("data-day"));
  const titles = () => grids.evaluateAll(list => list.map(grid => { const title = document.getElementById(grid.getAttribute("aria-labelledby")); const lists = title.querySelectorAll("select");
    return lists.length ? [...lists].map(list => list.selectedOptions[0].textContent).join(" ") : title.textContent.trim(); }));
  assert.deepEqual(await titles(), ["March 2026", "April 2026"], where + "two months");
  assert.equal((await calendar.locator("[data-day='2026-03-17']").innerText()).replace(/\s+/g, " "), "17 *", where + "a day drawn by the page");
  assert.equal((await calendar.locator("[data-day='2026-03-18']").innerText()).trim(), "18", where);
  assert.equal(await calendar.getByRole("button", { name: "Previous month" }).count(), 1, where);
  assert.equal(await calendar.getByRole("button", { name: "Next month" }).count(), 1, where);
  await calendar.locator("[data-day='2026-04-15']").click(); await settled();
  assert.deepEqual(await log(), ["2026-04-15"], where);
  assert.deepEqual(await titles(), ["March 2026", "April 2026"], where + "a day of the second month does not move them");
  await calendar.getByRole("button", { name: "Next month" }).click(); await settled();
  assert.deepEqual(await titles(), ["April 2026", "May 2026"], where);
  await calendar.locator("[data-day='2026-05-31']").focus(); await calendar.locator("[data-day='2026-05-31']").press("ArrowRight"); await settled();
  assert.equal(await focused(), "2026-06-01", where + "the arrow goes on");
  assert.deepEqual(await titles(), ["June 2026", "July 2026"], where + "and its month comes first");
  await calendar.getByRole("combobox", { name: "Year" }).selectOption("2027"); await settled();
  assert.deepEqual((await titles())[0], "June 2027", where + "to another year");
  await calendar.getByRole("combobox", { name: "Month" }).selectOption("01"); await settled();
  assert.deepEqual(await titles(), ["January 2027", "February 2027"], where);

  const field = page.getByRole("button", { name: /Stay|Pick dates/ }).first();
  assert.equal(await field.getAttribute("aria-required"), "true", where);
  assert.equal(await page.locator("input.kit-must").count(), 1, where + "a form sees that it is empty");
  await field.click(); await settled();
  const panel = page.getByRole("dialog", { name: "Stay" });
  await panel.locator("[data-day='2030-03-05']").click(); await settled();
  assert.equal(await panel.isVisible(), true, where + "one end is not the end");
  await panel.locator("[data-day='2030-04-02']").click(); await settled();
  assert.equal(await panel.isVisible(), false, where + "closes with both");
  assert.match(await field.innerText(), /5 Mar.*2 Apr 2030/, where);
  assert.equal(await page.locator("input.kit-must").count(), 0, where);
  await page.getByRole("button", { name: /Clear/ }).click(); await settled();
  assert.match(await field.innerText(), /Pick dates/, where + "emptied");
  assert.equal(await field.evaluate(node => node === document.activeElement), true, where + "the focus is back on the field");
  if (screen === "desktop") {
    await field.click(); await settled();
    const [a, b] = await panel.getByRole("grid").evaluateAll(list => list.map(grid => grid.getBoundingClientRect().left));
    assert.ok(b > a + 100, where + "side by side");
    await page.keyboard.press("Escape");
  }
});
