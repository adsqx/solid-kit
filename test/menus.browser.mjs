// Menus in Solid, React and Angular: the menu of the right button and of a long press, letters, a bar, menus from data.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const data = `const items = [{ id: "copy", label: "Copy" }, { id: "cut", label: "Cut" }, { id: "close", label: "Close" }, { id: "paste", label: "Paste", disabled: true },
  { id: "more", label: "More", line: true, items: [{ id: "rename", label: "Rename" }] }];
  window.log = []; window.set = () => {}; const pick = id => window.log.push(id); items.forEach(item => { item.onSelect = () => pick(item.id); item.items?.forEach(sub => sub.onSelect = () => pick(sub.id)); });
  const area = "display:block;width:280px;height:120px;border:1px dashed gray";
  const commands = ["Rename", "Duplicate", "Archive"].map(label => ({ value: label, label }));`;
const fixtures = {
  solid: `import { createComponent as c } from "solid-js"; import { render } from "solid-js/web"; import { ActionMenu, CommandDialog, ContextMenu, KitButton, Menubar } from "./src/index"; import { createSignal } from "solid-js"; ${data}
    const [open, setOpen] = createSignal(false);
    const box = () => { const node = document.createElement("div"); node.style.cssText = area; node.textContent = "Right click here"; return node; };
    render(() => [c(KitButton, { onClick: () => setOpen(true), children: "Open palette" }), c(CommandDialog, { label: "Palette", items: commands, get open() { return open(); }, onClose: () => setOpen(false), onSelect: item => pick(item.value), renderItem: item => item.label + "!" }),
      c(ContextMenu, { label: "Canvas", actions: items, get children() { return box(); } }),
      c(Menubar, { label: "Bar", get children() { return [c(ActionMenu, { label: "File", actions: items }), c(ActionMenu, { label: "Edit", actions: [{ id: "undo", label: "Undo" }] })]; } })], document.getElementById("app"));`,
  react: `import { createElement as h, useState } from "react"; import { createRoot } from "react-dom/client"; import { ActionMenu, CommandDialog, ContextMenu, KitButton, Menubar } from "./adapters/react/index"; ${data}
    function Palette() { const [open, setOpen] = useState(false); return [h(KitButton, { key: 1, onClick: () => setOpen(true) }, "Open palette"), h(CommandDialog, { key: 2, label: "Palette", items: commands, open, onClose: () => setOpen(false), onSelect: item => pick(item.value), renderItem: item => item.label + "!" })]; }
    createRoot(document.getElementById("app")).render([h(Palette, { key: 0 }), h(ContextMenu, { key: 1, label: "Canvas", actions: items }, h("div", { style: { display: "block", width: 280, height: 120, border: "1px dashed gray" } }, "Right click here")),
      h(Menubar, { key: 2, label: "Bar" }, h(ActionMenu, { label: "File", actions: items }), h(ActionMenu, { label: "Edit", actions: [{ id: "undo", label: "Undo" }] }))]);`,
  angular: `import "@angular/compiler"; import { Component, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { ActionMenu, ContextMenu, Menubar, CommandDialog, KitButton } from "./dist/angular/adapters/angular/index.js"; ${data}
    class App { commands = commands; open = false; pick = pick; items = items; undo = [{ id: "undo", label: "Undo" }]; area = area; }
    Component({ selector: "app-root", imports: [ActionMenu, CommandDialog, ContextMenu, KitButton, Menubar], template: '<button kitButton (click)="open = true">Open palette</button>'
      + '<kit-command-dialog label="Palette" [items]="commands" [open]="open" (openChange)="open = $event" (picked)="pick($event.value)" [itemTemplate]="drawn"/><ng-template #drawn let-item>{{item.label}}!</ng-template>'
      + '<kit-context-menu label="Canvas" [items]="items"><div kitTarget [style]="area">Right click here</div></kit-context-menu>'
      + '<kit-menubar aria-label="Bar"><kit-action-menu label="File" [items]="items"/><kit-action-menu label="Edit" [items]="undo"/></kit-menubar>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("menus", fixtures, async (page, where, screen) => {
  const settled = () => page.evaluate(() => new Promise(done => setTimeout(done, 150)));
  const menu = name => page.getByRole("menu", { name }), focused = () => page.evaluate(() => document.activeElement?.textContent?.trim());
  const log = () => page.evaluate(() => window.log.splice(0));
  await page.getByRole("button", { name: "Open palette" }).click(); await settled();
  const palette = page.getByRole("dialog", { name: "Palette" });
  await palette.getByRole("combobox").fill("ren"); await settled();
  assert.deepEqual((await palette.getByRole("option").allInnerTexts()).map(text => text.trim()), ["Rename!"], where + "filtered, and drawn by the page");
  await palette.getByRole("combobox").press("Enter"); await settled();
  assert.deepEqual(await log(), ["Rename"], where);
  assert.equal(await palette.isVisible(), false, where + "closed after the choice");

  const target = page.getByText("Right click here"), box = await target.boundingBox();

  const at = { x: box.x + 200, y: box.y + 60 };
  if (screen === "desktop") await page.mouse.click(at.x, at.y, { button: "right" });
  else {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] }); await page.waitForTimeout(800);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }
  await settled();
  assert.equal(await menu("Canvas").isVisible(), true, where + "opens and stays open");
  const shown = await menu("Canvas").boundingBox();
  if (screen === "desktop") assert.ok(Math.abs(shown.x - at.x) < 12 && Math.abs(shown.y - at.y) < 12, where + `at the pointer, not at ${JSON.stringify(shown)}`);
  if (screen === "phone") {
    await menu("Canvas").getByRole("menuitem", { name: "Cut" }).tap(); await settled();
    assert.deepEqual(await log(), ["cut"], where + "a tap chooses");
    assert.equal(await menu("Canvas").isVisible(), false, where);
    return;
  }
  assert.equal(await focused(), "Copy", where);
  await page.keyboard.press("c"); assert.equal(await focused(), "Cut", where + "a letter goes on to the next");
  await page.keyboard.press("c"); assert.equal(await focused(), "Close", where);
  await page.keyboard.press("c"); assert.equal(await focused(), "Copy", where + "and round again");
  await page.waitForTimeout(700); await page.keyboard.type("cl"); assert.equal(await focused(), "Close", where + "two letters");
  await page.keyboard.press("Enter"); await settled();
  assert.deepEqual(await log(), ["close"], where);
  assert.equal(await menu("Canvas").isVisible(), false, where + "a choice closes");

  await page.getByRole("menuitem", { name: "File" }).click(); await settled();
  assert.equal(await menu("File").locator("hr,[role=separator]").count(), 1, where + "a line from data");
  await page.keyboard.press("End"); await page.keyboard.press("ArrowRight"); await settled();
  assert.equal(await menu("More").isVisible(), true, where + "a menu inside from data");
  assert.equal(await focused(), "Rename", where);
  await page.keyboard.press("ArrowLeft"); await settled();
  assert.equal(await menu("More").isVisible(), false, where + "left goes back");
  await page.keyboard.press("ArrowUp"); await page.keyboard.press("ArrowRight"); await settled();
  assert.equal(await menu("Edit").isVisible(), true, where + "right opens the next menu of the bar");
  assert.equal(await menu("File").isVisible(), false, where);
  await page.keyboard.press("Escape"); await settled();
  assert.equal(await menu("Edit").isVisible(), false, where);
  {
    await page.getByRole("menuitem", { name: "File" }).click(); await page.getByRole("menuitem", { name: "Edit" }).hover(); await settled();
    assert.equal(await menu("Edit").isVisible(), true, where + "the pointer opens the next one");
    await page.mouse.click(600, 600); await settled();
    assert.equal(await menu("Edit").isVisible(), false, where + "a press outside closes");
    await page.mouse.click(at.x, at.y, { button: "right" }); await settled(); await page.mouse.click(at.x - 100, at.y + 20, { button: "right" }); await settled();
    assert.equal(await menu("Canvas").isVisible(), true, where + "a second right click moves it");
    assert.ok(Math.abs((await menu("Canvas").boundingBox()).x - (at.x - 100)) < 12, where + "to the new place");
    await page.mouse.click(600, 600); await settled();
    assert.equal(await menu("Canvas").isVisible(), false, where);
  }
});
