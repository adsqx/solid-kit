// A controlled native input keeps what the browser set when the owner takes the change, and goes back when the owner does not.
import "@angular/compiler";
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><app-root></app-root>", { pretendToBeVisual: true });
for (const name of ["window", "document", "Node", "Element", "HTMLElement", "Event", "MutationObserver", "requestAnimationFrame", "cancelAnimationFrame"])
  globalThis[name] = dom.window[name] ?? dom.window;
globalThis.ResizeObserver = class { observe() {} disconnect() {} };

const { ApplicationRef, Component, provideZonelessChangeDetection } = await import("@angular/core");
const { bootstrapApplication } = await import("@angular/platform-browser");
const { Checkbox, Switch, RadioGroup, DataTable } = await import("../../dist/angular/adapters/angular/index.js");

class App {
  accept = true; checked = false; on = false; mixed = true; radio = "a"; selected = new Set();
  options = [{ value: "a", label: "A" }, { value: "b", label: "B" }];
  rows = [{ id: 1 }, { id: 2 }];
  by = row => row.id;
  columns = [{ id: "id", head: "Id", cell: row => row.id }];
  take(key, value) { if (this.accept) this[key] = value; }
}
Component({
  selector: "app-root", imports: [Checkbox, Switch, RadioGroup, DataTable],
  template: `<kit-checkbox id="c" [checked]="checked" (checkedChange)="take('checked', $event)"/>
    <kit-switch id="s" [checked]="on" (checkedChange)="take('on', $event)"/>
    <kit-checkbox id="m" [indeterminate]="mixed" (checkedChange)="take('mixed', false)"/>
    <kit-radio-group label="r" [options]="options" [value]="radio" (valueChange)="take('radio', $event)"/>
    <kit-data-table label="t" [rows]="rows" [by]="by" [columns]="columns" [selected]="selected" (selectedChange)="take('selected', $event)"/>`,
})(App);

test("checkbox, switch, radios and table rows follow their owner without a flicker", async () => {
  const app = await bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
  const root = document.querySelector("app-root"), owner = app.components[0].instance, settle = () => app.injector.get(ApplicationRef).whenStable();
  await settle();
  const box = id => root.querySelector(`#${id} input`), radios = () => [...root.querySelectorAll("input[type=radio]")];
  for (const [name, input] of [["checkbox", box("c")], ["switch", box("s")], ["row", root.querySelector("tbody input")]]) {
    owner.accept = true; input.click();
    assert.equal(input.checked, true, name + " is not written back before the owner has rendered");
    await settle(); assert.equal(input.checked, true, name + " accepted");
    owner.accept = false; input.click();
    await settle(); assert.equal(input.checked, true, name + " rejected");
  }
  const mixed = box("m");
  owner.accept = false; assert.equal(mixed.indeterminate, true);
  mixed.click(); await settle();
  assert.deepEqual([mixed.indeterminate, mixed.checked], [true, false], "rejected: still mixed");
  owner.accept = true; mixed.click(); await settle();
  assert.equal(mixed.indeterminate, false, "accepted: no longer mixed");
  owner.accept = false; radios()[1].click(); await settle();
  assert.deepEqual(radios().map(radio => radio.checked), [true, false], "radio rejected");
  owner.accept = true; radios()[1].click(); assert.equal(radios()[1].checked, true); await settle();
  assert.deepEqual(radios().map(radio => radio.checked), [false, true], "radio accepted");
  const all = root.querySelector("thead input");
  owner.accept = false; all.click(); await settle();
  assert.deepEqual([all.checked, all.indeterminate], [false, true], "all rows rejected while one is chosen");
  app.destroy();
});
