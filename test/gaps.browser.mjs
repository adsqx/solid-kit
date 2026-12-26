// What people who built pages on the kit had to work around, in Solid, React and Angular: a menu behind an icon, a message that can
// be closed, the language of dates, what a drawn day says, fields of one height, a popover that is not built while closed,
// a sidebar that looks at its own place, time spent in waiting, even rows of buttons.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const data = `const day = 86400000, noon = Date.UTC(2026, 2, 2, 12), points = [0, 1, 2, 3].map(n => ({ time: noon + n * day, value: n })), columns = [{ id: "name", head: "Name", cell: row => (typeof row === "function" ? row() : row).name, sort: row => row.name }, { id: "price", head: "Price", cell: row => (typeof row === "function" ? row() : row).price, sort: row => row.price }], rows = [{ id: "a", name: "Ada", price: 3 }, { id: "b", name: "Bo", price: 1 }],
  trace = [{ id: "1", kind: "tool", title: "Send the letter", status: "done", startedAt: 0, endedAt: 605000, waited: 600000, input: { to: "Ada" }, output: "Sent" }], folds = [{ value: "a", title: "One", content: "1" }], chips = ["All", "Flights", "Hotels", "Trains", "Cars", "Events", "Food"].map(label => ({ value: label, label })), log = window.log = [], none = () => {};`;
const style = `<style>.box{width:300px} .low{width:200px;height:60px} .wide{--kit-day:3.4rem;width:320px} .side{width:360px;display:flow-root}</style>`;
const fixtures = {
  solid: `import { createComponent as c, createSignal } from "solid-js"; import { render } from "solid-js/web"; import { Accordion, ActionMenu, Alert, Avatar, Calendar, DataTable, DatePicker, Empty, FileDrop, KitButton, LineChart, Popover, Segments, Sidebar, Slider, Sparkline, TagsInput, TextField, Toaster, Trace, toast } from "./src/index"; ${data}
    const [narrow, setNarrow] = createSignal(400), [lang, setLang] = createSignal(), box = (name, child, lang) => { const node = document.createElement("div"); node.className = name; if (lang) node.lang = lang; render(() => child(), document.getElementById("app").appendChild(node)); };
    window.set = next => { if (next.narrow) setNarrow(next.narrow); if (next.locale) setLang(next.locale); }; window.offer = () => toast("Moved", { actions: [{ label: "Undo", run: () => log.push("undo") }] });
    const Inside = () => { log.push("built"); const input = document.createElement("input"); input.autofocus = true; input.setAttribute("aria-label", "Inside"); return input; };
    box("menu", () => c(ActionMenu, { label: "More", triggerContent: "*", triggerProps: { look: "icon" }, actions: [{ label: "Copy", onSelect: none }] }));
    box("alert", () => c(Alert, { title: "Saved", onClose: () => log.push("closed"), closeLabel: "Hide", children: "All of it" })); box("low", () => c(Sparkline, { values: [1, 3, 2], fill: true })); box("who", () => c(Avatar, { name: "Biscuit, a dog" }));
    box("month", () => c(Calendar, { label: "Free days", value: "2026-03-02", onChange: none, get locale() { return lang(); }, renderDay: (day, number) => day === "2026-03-04" ? [number, " 40 zł"] : number }), "de"); box("wide", () => c(Calendar, { label: "Wide", value: "2026-03-02", onChange: none }), "en_US");
    box("date", () => c(DatePicker, { label: "Date", value: "2026-03-02", onChange: none, get locale() { return lang(); } }), "de"); box("chart", () => c(LineChart, { label: "Sales", points, format: String, get locale() { return lang(); } }), "de");
    box("stack", () => c(DataTable, { label: "People", rows, columns, by: row => row.id, stack: true, selected: new Set() })); box("fields", () => [c(TextField, { label: "Plain" }), c(TagsInput, { label: "Tags", value: [], onChange: none })]);
    box("drop", () => c(FileDrop, { label: "Photos", accept: "image/*", multiple: true, onChoose: ({ files, rejected }) => log.push([files.map(f => f.name), rejected.map(r => r.file.name)]) })); box("pop", () => c(Popover, { trigger: open => c(KitButton, { children: "Open", onClick: open.onClick, get "aria-controls"() { return open["aria-controls"]; } }), label: "Panel", get children() { return c(Inside, {}); } }));
    box("side", () => c(Sidebar, { label: "Main", get narrow() { return narrow(); }, open: false, onClose: none, children: "Links" })); box("trace", () => c(Trace, { steps: trace, open: true })); box("slide", () => c(Slider, { label: "Volume", min: 0, max: 10, value: 4, onInput: none }));
    box("box empty", () => c(Empty, { title: "Nothing", get children() { const p = document.createElement("a"); p.href = "#"; p.textContent = "Add one"; return ["It is empty. ", p, " now."]; } })); box("folds", () => c(Accordion, { single: true, items: folds })); box("box chips", () => c(Segments, { label: "Kind", options: chips, value: "All", onChange: none, even: true })); box("toasts", () => c(Toaster, { time: 0 }));`,
  react: `import { createElement as h, useState } from "react"; import { createRoot } from "react-dom/client"; import { flushSync } from "react-dom"; import { Accordion, ActionMenu, Alert, Avatar, Calendar, DataTable, DatePicker, Empty, FileDrop, KitButton, LineChart, Popover, Segments, Sidebar, Slider, Sparkline, TagsInput, TextField, Toaster, Trace, toast } from "./adapters/react/index"; ${data}
    const box = (className, child, lang) => h("div", { key: className, className, lang }, child); window.offer = () => toast("Moved", { actions: [{ label: "Undo", run: () => log.push("undo") }] });
    function Inside() { useState(() => log.push("built")); return h("input", { autoFocus: true, "aria-label": "Inside" }); }
    function App() { const [narrow, setNarrow] = useState(400), [locale, setLang] = useState(); window.set = next => flushSync(() => { if (next.narrow) setNarrow(next.narrow); if (next.locale) setLang(next.locale); });
      return [box("menu", h(ActionMenu, { label: "More", triggerContent: "*", triggerProps: { look: "icon" }, actions: [{ label: "Copy", onSelect: none }] })),
        box("alert", h(Alert, { title: "Saved", onClose: () => log.push("closed"), closeLabel: "Hide" }, "All of it")), box("low", h(Sparkline, { values: [1, 3, 2], fill: true })), box("who", h(Avatar, { name: "Biscuit, a dog" })),
        box("month", h(Calendar, { label: "Free days", value: "2026-03-02", onChange: none, locale, renderDay: (day, number) => day === "2026-03-04" ? [number, " 40 zł"] : number }), "de"), box("wide", h(Calendar, { label: "Wide", value: "2026-03-02", onChange: none }), "en_US"),
        box("date", h(DatePicker, { label: "Date", value: "2026-03-02", onChange: none, locale }), "de"), box("chart", h(LineChart, { label: "Sales", points, format: String, locale }), "de"),
        box("stack", h(DataTable, { label: "People", rows, columns, by: row => row.id, stack: true, selected: new Set() })), box("fields", [h(TextField, { key: 1, label: "Plain" }), h(TagsInput, { key: 2, label: "Tags", value: [], onChange: none })]),
        box("drop", h(FileDrop, { label: "Photos", accept: "image/*", multiple: true, onChoose: ({ files, rejected }) => log.push([files.map(f => f.name), rejected.map(r => r.file.name)]) })), box("pop", h(Popover, { trigger: open => h(KitButton, open, "Open"), label: "Panel" }, h(Inside))),
        box("side", h(Sidebar, { label: "Main", narrow, open: false, onClose: none }, "Links")), box("trace", h(Trace, { steps: trace, open: true })), box("slide", h(Slider, { label: "Volume", min: 0, max: 10, value: 4, onInput: none })),
        box("box empty", h(Empty, { title: "Nothing" }, "It is empty. ", h("a", { href: "#" }, "Add one"), " now.")), box("folds", h(Accordion, { single: true, items: folds })), box("box chips", h(Segments, { label: "Kind", options: chips, value: "All", onChange: none, even: true })), box("toasts", h(Toaster, { time: 0 }))]; }
    createRoot(document.getElementById("app")).render(h(App));`,
  angular: `import "@angular/compiler"; import { ChangeDetectorRef, Component, inject, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { Accordion, ActionMenu, Alert, Avatar, Calendar, DataTable, DatePicker, Empty, FileDrop, Fold, LineChart, Popover, PopoverContent, Segments, Sidebar, Slider, Sparkline, TagsInput, TextField, Toaster, Trace, toast } from "./dist/angular/adapters/angular/index.js"; ${data}
    class Inside { constructor() { log.push("built"); } } Component({ selector: "x-inside", template: '<input autofocus aria-label="Inside">' })(Inside);
    class App { narrow = 400; locale; points = points; columns = columns; rows = rows; trace = trace; chips = chips; log = log; changes = inject(ChangeDetectorRef); values = [1, 3, 2]; tags = []; chosen = new Set(); menu = [{ label: "Copy", onSelect: none }]; key = row => row.id; names = list => list.map(one => (one.file ?? one).name);
      constructor() { window.offer = () => toast("Moved", { actions: [{ label: "Undo", run: () => log.push("undo") }] }); window.set = next => { Object.assign(this, next); this.changes.markForCheck(); }; } }
    Component({ selector: "app-root", imports: [Accordion, ActionMenu, Alert, Avatar, Calendar, DataTable, DatePicker, Empty, FileDrop, Fold, Inside, LineChart, Popover, PopoverContent, Segments, Sidebar, Slider, Sparkline, TagsInput, TextField, Toaster, Trace], template: '<div class="menu"><kit-action-menu label="More" triggerLook="icon" [items]="menu"><span kitTrigger>*</span></kit-action-menu></div>'
      + '<div class="alert"><kit-alert title="Saved" closeLabel="Hide" (dismiss)="log.push(&quot;closed&quot;)">All of it</kit-alert></div><div class="low"><kit-sparkline [values]="values" fill/></div><div class="who"><kit-avatar name="Biscuit, a dog"/></div>'
      + '<div class="month" lang="de"><kit-calendar label="Free days" value="2026-03-02" [locale]="locale" [dayTemplate]="cell"/><ng-template #cell let-day let-number="number">{{number}}@if (day === "2026-03-04") { 40 zł}</ng-template></div><div class="wide" lang="en_US"><kit-calendar label="Wide" value="2026-03-02"/></div>'
      + '<div class="date" lang="de"><kit-date-picker label="Date" value="2026-03-02" [locale]="locale"/></div><div class="chart" lang="de"><kit-line-chart label="Sales" [points]="points" [locale]="locale"/></div>'
      + '<div class="stack"><kit-data-table label="People" [rows]="rows" [columns]="columns" [by]="key" stack [selected]="chosen"/></div><div class="fields"><kit-text-field label="Plain"/><kit-tags-input label="Tags" [value]="tags"/></div>'
      + '<div class="drop"><kit-file-drop label="Photos" accept="image/*" multiple (choose)="log.push([names($event.files), names($event.rejected)])"/></div><div class="pop"><kit-popover text="Open" label="Panel"><ng-template kitContent><x-inside/></ng-template></kit-popover></div>'
      + '<div class="side"><kit-sidebar label="Main" [narrow]="narrow" [open]="false">Links</kit-sidebar></div><div class="trace"><kit-trace [steps]="trace" [open]="true"/></div><div class="slide"><kit-slider label="Volume" [min]="0" [max]="10" [value]="4"/></div>'
      + '<div class="box empty"><kit-empty title="Nothing">It is empty. <a href="#">Add one</a> now.</kit-empty></div><div class="folds"><kit-accordion single><details kitFold title="One">1</details></kit-accordion></div><div class="box chips"><kit-segments label="Kind" [options]="chips" value="All" even/></div><div class="toasts"><kit-toaster [time]="0"/></div>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("gaps", fixtures, async (page, where, screen) => {
  await page.evaluate(html => document.head.insertAdjacentHTML("beforeend", html), style);
  const settled = () => page.evaluate(() => new Promise(done => setTimeout(done, 120))), log = () => page.evaluate(() => window.log.splice(0)), box = selector => page.locator(selector).first().evaluate(node => { const { width, height, left, right } = node.getBoundingClientRect(); return { width, height, left, right }; });
  await settled();
  assert.deepEqual(await log(), [], where + "a closed popover builds nothing");

  const more = page.getByRole("button", { name: "More", exact: true });
  assert.deepEqual([await more.innerText(), await more.getAttribute("data-look")], ["*", "icon"], where + "a menu behind an icon");
  const alert = page.locator(".alert");
  await alert.getByRole("button", { name: "Hide" }).click(); assert.deepEqual(await log(), ["closed"], where);
  const [low, spark] = [await box(".low"), await box(".kit-spark")]; assert.deepEqual([spark.width, spark.height], [low.width, low.height], where + "a sparkline fills its box");
  assert.equal((await page.locator(".kit-avatar").innerText()).trim().toUpperCase(), "BI", where);

  const month = page.locator(".month"), drawn = month.locator("button").filter({ hasText: "40 zł" });
  assert.match(await month.innerText(), /März 2026/, where + "the nearest lang");
  assert.match(await page.locator(".wide").innerText(), /March 2026/, where + "a lang that is no language is left out");
  assert.match(await page.locator(".date button").first().innerText(), /02\.03\.2026/, where);
  await page.getByRole("img", { name: "Sales" }).focus(); await page.keyboard.press("ArrowRight"); await settled();
  assert.match(await page.locator(".chart .kit-tip").innerText(), /März/, where);
  assert.deepEqual([await drawn.count(), await month.getByRole("button", { name: "Mittwoch, 4. März 2026 4 40 zł", exact: true }).count()], [1, 1], where + "what is drawn in a day is read after its date");
  await page.evaluate(() => window.set({ locale: "fr" })); await settled();
  assert.match(await month.innerText(), /mars 2026/, where); assert.match(await page.locator(".date button").first().innerText(), /mars/, where);
  const wide = await box(".wide .kit-calendar table"), days = await page.locator(".wide th").evaluateAll(all => all.map(node => node.getBoundingClientRect().right)), cells = await page.locator(".wide tbody tr:nth-child(2) button").evaluateAll(all => all.map(node => node.getBoundingClientRect().right));
  assert.ok(Math.max(...days) <= wide.right + 1 && Math.max(...cells) <= wide.right + 1 && wide.right <= (await box(".wide")).right + 1, where + "a high day does not push the month out of its place");

  const tick = await box(".stack [data-stack] tbody .kit-check"), sorts = page.locator(".stack thead button");
  assert.ok(Math.abs(tick.width - (screen === "phone" ? 22 : 20)) < 4 && tick.width === tick.height, where + "the box of the kit, not of the browser: " + tick.width);
  assert.equal(await sorts.first().evaluate(button => { button.focus(); return document.activeElement === button; }), screen !== "phone", where + "a heading that is not seen does not take the focus");
  const [plain, tags] = [await box(".fields .kit-field-box"), await box(".fields .kit-tags .kit-field-box")]; assert.ok(Math.abs(plain.height - tags.height) < 1, `${where}fields of one height: ${plain.height} and ${tags.height}`);
  await page.locator(".drop input[type=file]").setInputFiles([{ name: "a.png", mimeType: "image/png", buffer: Buffer.from("a") }, { name: "b.txt", mimeType: "text/plain", buffer: Buffer.from("b") }]); await settled();
  assert.deepEqual(await log(), [[["a.png"], ["b.txt"]]], where + "one event for a choice");

  const open = page.locator(".pop button").first();
  await open.click(); await settled(); assert.deepEqual(await log(), ["built"], where);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Inside", where + "the focus goes in");
  assert.equal(await open.evaluate(button => { const panel = document.getElementById(button.getAttribute("aria-controls")); return !!panel?.contains(document.activeElement); }), true, where + "the button names its panel");
  await page.keyboard.press("Escape"); await settled(); assert.equal(await open.evaluate(button => document.activeElement === button), true, where + "and comes back");

  const side = page.locator(".side nav");
  assert.equal(await side.isVisible(), false, where + "the place is narrow");
  await page.evaluate(() => window.set({ narrow: 200 })); await settled(); assert.equal(await side.isVisible(), true, where + "and is not any more");
  await page.locator(".side").evaluate(node => { node.style.width = "150px"; }); await settled(); assert.equal(await side.isVisible(), false, where + "the place got narrow");
  await page.locator(".side").evaluate(node => { node.style.width = "300px"; }); await settled(); assert.equal(await side.isVisible(), true, where + "and wide again");

  const trace = page.locator(".trace"), words = await trace.innerText();
  assert.doesNotMatch(words, /10\s?m/, where + "waiting for a yes is not work: " + words); assert.match(words, /5(\.0)?\s?s/, where);
  await trace.getByText("Send the letter").first().click().catch(() => {}); await settled();
  assert.equal(await trace.locator("figure").count(), 2, where + "input and output are figures");
  assert.equal((await page.locator(".slide").ariaSnapshot()).match(/4/g)?.length, 1, where + "the value is read once: " + await page.locator(".slide").ariaSnapshot());
  const tops = await page.locator(".empty .kit-empty").evaluate(node => { const range = document.createRange(), last = node.querySelector("a"); range.setStart(node.querySelector("strong").nextSibling, 0); range.setEndAfter(last.nextSibling.nextSibling ?? last.nextSibling); return [range.getBoundingClientRect().height, last.getBoundingClientRect().height]; });
  assert.ok(tops[0] < tops[1] * 1.6, where + "a sentence with a link is one line: " + tops);
  const mid = selector => box(selector).then(at => (at.left + at.right) / 2); assert.ok(Math.abs(await mid(".empty") - await page.locator(".empty strong").evaluate(node => { const range = document.createRange(); range.selectNodeContents(node); const { left, right } = range.getBoundingClientRect(); return (left + right) / 2; })) < 2, where + "and stands in the middle");
  assert.match(await page.locator(".folds details").first().getAttribute("name"), /0\.\d+/, where + "two copies of the kit do not close each other's");
  const inRows = await page.locator(".chips button").evaluateAll(all => { const rows = {}; for (const one of all) { const top = Math.round(one.getBoundingClientRect().top); rows[top] = (rows[top] ?? 0) + 1; } return Object.values(rows); });
  assert.ok(inRows.length > 1 && Math.min(...inRows) > 1, where + "no button is alone in a row: " + inRows);
  const chips = await box(".chips .kit-segments"), first = await box(".chips button"); assert.ok(Math.abs(first.left - (await box(".chips")).left) < 1.5, `${where}the first one stands at the edge ${first.left} ${chips.left}`);

  await page.evaluate(() => window.offer()); await page.getByRole("button", { name: "Undo" }).click({ timeout: 2000 }); await page.waitForTimeout(400);
  assert.deepEqual([await log(), await page.locator(".kit-toast").count()], [["undo"], 0], where + "a list of actions");
});
