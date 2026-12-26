// Narrow boxes: a card head with wide actions, a row with a long note, a lone quiet button, a toast over a sheet's buttons,
// and the search field of a list of commands, in Solid, React and Angular.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const data = `const period = [["7", "7 days"], ["30", "30 days"], ["90", "Quarter"]].map(([value, label]) => ({ value, label })),
  view = [["t", "Table"], ["c", "Cards"]].map(([value, label]) => ({ value, label })), items = [{ value: "a", label: "Alpha", group: "Go to" }];
  const email = "alexandra.konstantinopoulou@northwindtraders.example"; window.set = () => {};`;
const fixtures = {
  solid: `import { createSignal, createComponent as c } from "solid-js"; import { render } from "solid-js/web";
    import { Badge, Card, Command, KitButton, Row, Rows, Segments, Sheet, Toaster, toast } from "./src/index"; ${data}
    const segments = (label, options) => c(Segments, { label, look: "track", value: options[0].value, onChange() {}, options });
    const actions = () => [segments("View", view), segments("Period", period)];
    render(() => { const [open, setOpen] = createSignal(false); const box = document.createElement("div"); box.className = "box";
      render(() => [c(Card, { title: "Revenue by month", hint: "Net of refunds, in the currency of the workspace.", get actions() { return actions(); } }),
        c(Card, { eyebrow: "Billing", title: "Invoices of the year", get actions() { return actions(); } }),
        c(Card, { title: "Team", hint: "Who can see the workspace.", get actions() { return c(Badge, { children: "5 seats" }); } }),
        c(Rows, { label: "People", get children() { return [c(Row, { title: "Alexandra", note: email, value: "Seen 2 days ago", get actions() { return c(KitButton, { children: "Invite again" }); } }),
          c(Row, { title: "Till", note: "ends in 4f2a, made 3 May", value: "Read only", get actions() { return c(KitButton, { look: "quiet", children: "Revoke" }); } })]; } }),
        c(Command, { label: "Find", items })], box);
      return [box, c(KitButton, { onClick: () => setOpen(true), children: "Open" }), c(Toaster, {}),
        c(Sheet, { title: "Deal", get open() { return open(); }, onClose: () => setOpen(false), get footer() { return [c(KitButton, { onClick: () => toast("Saved", { time: 0 }), children: "Say" }), c(KitButton, { look: "solid", children: "Save" })]; }, children: "A deal with Northwind." })];
    }, document.getElementById("app"));`,
  react: `import { createElement as h, useState } from "react"; import { createRoot } from "react-dom/client";
    import { Badge, Card, Command, KitButton, Row, Rows, Segments, Sheet, Toaster, toast } from "./adapters/react/index"; ${data}
    const segments = (label, options) => h(Segments, { key: label, label, look: "track", value: options[0].value, onChange() {}, options });
    const actions = [segments("View", view), segments("Period", period)];
    function App() { const [open, setOpen] = useState(false); return [
      h("div", { key: "box", className: "box" },
        h(Card, { title: "Revenue by month", hint: "Net of refunds, in the currency of the workspace.", actions }),
        h(Card, { eyebrow: "Billing", title: "Invoices of the year", actions }),
        h(Card, { title: "Team", hint: "Who can see the workspace.", actions: h(Badge, {}, "5 seats") }),
        h(Rows, { label: "People" }, h(Row, { title: "Alexandra", note: email, value: "Seen 2 days ago", actions: h(KitButton, {}, "Invite again") }),
          h(Row, { title: "Till", note: "ends in 4f2a, made 3 May", value: "Read only", actions: h(KitButton, { look: "quiet" }, "Revoke") })),
        h(Command, { label: "Find", items })),
      h(KitButton, { key: "open", onClick: () => setOpen(true) }, "Open"), h(Toaster, { key: "toasts" }),
      h(Sheet, { key: "sheet", title: "Deal", open, onClose: () => setOpen(false), footer: [h(KitButton, { key: "say", onClick: () => toast("Saved", { time: 0 }) }, "Say"), h(KitButton, { key: "save", look: "solid" }, "Save")] }, "A deal with Northwind.")]; }
    createRoot(document.getElementById("app")).render(h(App));`,
  angular: `import "@angular/compiler"; import { Component, provideZonelessChangeDetection, signal } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser";
    import { Badge, Card, Command, KitButton, Row, Rows, Segments, Sheet, Toaster, toast } from "./dist/angular/adapters/angular/index.js"; ${data}
    class App { period = period; view = view; items = items; email = email; open = signal(false); say = () => toast("Saved", { time: 0 }); }
    const actions = '<kit-segments kitActions label="View" look="track" value="t" [options]="view"/><kit-segments kitActions label="Period" look="track" value="7" [options]="period"/>';
    Component({ selector: "app-root", imports: [Badge, Card, Command, KitButton, Row, Rows, Segments, Sheet, Toaster], template: '<div class="box">'
      + '<kit-card actions title="Revenue by month" hint="Net of refunds, in the currency of the workspace.">' + actions + '</kit-card>'
      + '<kit-card actions eyebrow="Billing" title="Invoices of the year">' + actions + '</kit-card>'
      + '<kit-card actions title="Team" hint="Who can see the workspace."><kit-badge kitActions>5 seats</kit-badge></kit-card>'
      + '<ul kitRows label="People"><li kitRow title="Alexandra" [note]="email" value="Seen 2 days ago"><button kitButton kitActions>Invite again</button></li>'
      + '<li kitRow title="Till" note="ends in 4f2a, made 3 May" value="Read only"><button kitButton look="quiet" kitActions>Revoke</button></li></ul>'
      + '<kit-command label="Find" [items]="items"/></div>'
      + '<button kitButton (click)="open.set(true)">Open</button><kit-toaster/>'
      + '<kit-sheet title="Deal" [open]="open()" (openChange)="open.set($event)">A deal with Northwind.<button kitButton kitFooter (click)="say()">Say</button><button kitButton kitFooter look="solid">Save</button></kit-sheet>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("narrow", fixtures, async (page, where, screen) => {
  if (screen === "phone") await page.setViewportSize({ width: 360, height: 740 });
  await page.addStyleTag({ content: ".box{display:grid;gap:.8rem;max-width:328px}" });
  await page.getByRole("button", { name: "Revoke" }).waitFor();
  const wrong = await page.evaluate(() => {
    const all = selector => [...document.querySelectorAll(selector)], rect = node => node.getBoundingClientRect(), wrong = [];
    for (const title of all(".box .kit-title")) {
      const range = document.createRange(); range.selectNodeContents(title);
      if (rect(title).width < 100 || range.getClientRects().length > 2) wrong.push(`the title "${title.textContent}" is ${Math.round(rect(title).width)} px wide`);
    }
    for (const actions of all(".box .kit-actions")) {
      const card = actions.closest(".kit-card"), edge = rect(card).right - parseFloat(getComputedStyle(card).paddingRight) - 1;
      const out = Math.max(...[actions, ...actions.querySelectorAll(".kit-segments, .kit-badge")].map(node => rect(node).right)) - edge;
      if (out > .5) wrong.push(`actions stick out of their card by ${Math.ceil(out)} px`);
    }
    const [long, key] = all(".box .kit-row"), note = long.querySelector("small"), main = long.querySelector(".kit-row-main"), value = long.querySelector(".kit-row-value");
    if (note.scrollWidth > note.clientWidth + 1) wrong.push("a long note runs out of its column");
    if (rect(main).right > rect(value).left + .5 && rect(main).bottom > rect(value).top + .5) wrong.push("a long note covers the value");
    const revoke = rect(key.querySelector("button"));
    if (revoke.width > rect(key).width / 2 || rect(key).right - revoke.right > 1) wrong.push(`a lone quiet button stands ${Math.round(revoke.left - rect(key).left)} px in, ${Math.round(revoke.width)} px wide`);
    if (document.querySelector(".kit-command .kit-field-box[role=group]")) wrong.push("the search field of a list of commands is a group without a name");
    return wrong;
  });

  await page.getByRole("button", { name: "Open" }).click();
  const sheet = page.getByRole("dialog", { name: "Deal" });
  await sheet.getByRole("button", { name: "Say" }).click();
  await page.locator(".kit-toast").waitFor(); await page.waitForTimeout(500);
  const [toast, ...buttons] = await Promise.all([page.locator(".kit-toast"), sheet.getByRole("button", { name: "Say" }), sheet.getByRole("button", { name: "Save" })].map(part => part.boundingBox()));
  if (buttons.some(button => toast.x < button.x + button.width && button.x < toast.x + toast.width && toast.y < button.y + button.height && button.y < toast.y + toast.height)) wrong.push("a toast covers a sheet's buttons");
  assert.deepEqual(wrong, [], where);
});
