// Keys and clicks that follow each other before the page is drawn again, as rollover typing and a fast double tap do:
// each one must act on what the one before it left, in Solid, React and Angular alike.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

// The page's state: every control writes its answer here and reads its value back from here.
const data = `const start = { text: "", number: 5, group: [], many: [], picked: null, asked: null, tags: [], range: [20, 80], days: {}, day: "2026-03-10",
    color: "#ff0000", open: [], split: 50, tab: "a", pressed: false, page: 1, rows: new Set(), sort: undefined, checked: false,
    chips: ["a", "b"], asking: false, busy: false, confirmed: 0, step: "approval", answers: [] };
  const said = window.said = [], options = [{ value: "a", label: "alpha" }, { value: "b", label: "beta" }, { value: "c", label: "gamma" }];
  const words = [{ value: "a", label: "One" }, { value: "b", label: "Two" }];
  const tree = [{ id: "fruit", label: "Fruit", children: [{ id: "fig", label: "Fig" }] }, { id: "tools", label: "Tools", children: [{ id: "saw", label: "Saw" }] }];
  const columns = [{ id: "name", head: "Name", cell: row => row.name, sort: row => row.name }], rows = [{ name: "one" }, { name: "two" }], by = row => row.name;
  const matching = typed => options.filter(option => option.label.startsWith(typed));`;

const fixtures = {
  solid: `import { createComponent as c, createSignal } from "solid-js"; import { render } from "solid-js/web";
    import { AlertDialog, Calendar, ChatInput, ColorField, Combobox, Command, DataTable, KitButton, MenuCheck, NumberField, Pagination, RangeSlider, Select, Split, Tabs, TabsList, TabsTrigger, TagsInput, Toggle, ToggleGroup, TraceStep, Tree } from "./src/index"; ${data}
    const state = window.state = {}, set = {};
    for (const key in start) { const [get, put] = createSignal(start[key], { equals: false }); Object.defineProperty(state, key, { get }); set[key] = value => put(() => value); }
    const [items, setItems] = createSignal(options); window.set = () => {};
    const box = (component, props) => () => c(component, props), bound = (key, name, on, props) => ({ ...props, get [name]() { return state[key]; }, [on]: set[key] });
    render(() => [
      c(ChatInput, { label: "Write", get value() { return state.text; }, onInput: set.text, onSend: text => said.push(text), onKeyDown: event => { if (event.key === "Tab") { event.preventDefault(); set.text("/help me"); } } }),
      c(NumberField, bound("number", "value", "onValueChange", { label: "Count" })),
      c(ToggleGroup, bound("group", "value", "onChange", { label: "Group", options: words })),
      c(Select, bound("many", "value", "onValueChange", { label: "Many", options })),
      c(Command, { label: "Find", get items() { return items(); }, onQuery: typed => setItems(matching(typed)), onSelect: item => set.picked(item.value) }),
      c(TagsInput, bound("tags", "value", "onValueChange", { label: "Tags" })),
      c(RangeSlider, bound("range", "value", "onValueChange", { label: "Range" })),
      c(Calendar, bound("days", "value", "onValueChange", { label: "Span", range: true, min: "2026-03-01", max: "2026-03-31" })),
      c(Calendar, bound("day", "value", "onValueChange", { label: "Day" })),
      c(ColorField, bound("color", "value", "onValueChange", { label: "Colour", alpha: false })),
      c(Tree, bound("open", "expanded", "onExpandedChange", { label: "Things", items: tree })),
      c(Split, bound("split", "value", "onChange", { label: "Split", first: "left", second: "right" })),
      c(Tabs, { get value() { return state.tab; }, onValueChange: set.tab, get children() { return c(TabsList, { get children() { return [c(TabsTrigger, { value: "a", children: "Tab a" }), c(TabsTrigger, { value: "b", children: "Tab b" })]; } }); } }),
      c(Toggle, bound("pressed", "pressed", "onChange", { children: "Bold" })),
      c(Pagination, bound("page", "page", "onChange", { pages: 9 })),
      c(DataTable, { label: "Data", columns, rows, by, get selected() { return state.rows; }, onSelectedChange: set.rows, get sort() { return state.sort; }, onSortChange: set.sort }),
      c(MenuCheck, bound("checked", "checked", "onChange", { children: "Grid" })),
      c(Combobox, bound("chips", "value", "onValueChange", { label: "Chips", options })),
      c(TraceStep, { title: "Send the mail", get state() { return state.step; }, onDecide: yes => { set.answers([...state.answers, yes]); set.step("done"); } }),
      c(KitButton, { onClick: () => set.asking(true), children: "Ask" }),
      c(AlertDialog, { title: "Delete?", get open() { return state.asking; }, get busy() { return state.busy; }, confirmLabel: "Delete", cancelLabel: "Keep", onClose: () => set.asking(false),
        onConfirm: () => { set.confirmed(state.confirmed + 1); set.busy(true); } }),
    ], document.getElementById("app"));`,
  react: `import { createElement as h, useState } from "react"; import { createRoot } from "react-dom/client";
    import { AlertDialog, Calendar, ChatInput, ColorField, Combobox, Command, DataTable, KitButton, MenuCheck, NumberField, Pagination, RangeSlider, Select, Split, Tabs, TabsList, TabsTrigger, TagsInput, Toggle, ToggleGroup, TraceStep, Tree } from "./adapters/react/index"; ${data}
    function App() {
      const [state, put] = useState(start), [items, setItems] = useState(options); window.state = state;
      const set = key => value => put(old => ({ ...old, [key]: value })), bound = (key, name, on, props) => ({ ...props, key, [name]: state[key], [on]: set(key) });
      return [
        h(ChatInput, { key: "text", label: "Write", value: state.text, onInput: set("text"), onSend: text => said.push(text), onKeyDown: event => { if (event.key === "Tab") { event.preventDefault(); set("text")("/help me"); } } }),
        h(NumberField, bound("number", "value", "onValueChange", { label: "Count" })),
        h(ToggleGroup, bound("group", "value", "onChange", { label: "Group", options: words })),
        h(Select, bound("many", "value", "onValueChange", { label: "Many", options })),
        h(Command, { key: "find", label: "Find", items, onQuery: typed => setItems(matching(typed)), onSelect: item => set("picked")(item.value) }),
        h(TagsInput, bound("tags", "value", "onValueChange", { label: "Tags" })),
        h(RangeSlider, bound("range", "value", "onValueChange", { label: "Range" })),
        h(Calendar, bound("days", "value", "onValueChange", { label: "Span", range: true, min: "2026-03-01", max: "2026-03-31" })),
        h(Calendar, bound("day", "value", "onValueChange", { label: "Day" })),
        h(ColorField, bound("color", "value", "onValueChange", { label: "Colour", alpha: false })),
        h(Tree, bound("open", "expanded", "onExpandedChange", { label: "Things", items: tree })),
        h(Split, bound("split", "value", "onChange", { label: "Split", first: "left", second: "right" })),
        h(Tabs, { key: "tab", value: state.tab, onValueChange: set("tab") }, h(TabsList, null, h(TabsTrigger, { value: "a" }, "Tab a"), h(TabsTrigger, { value: "b" }, "Tab b"))),
        h(Toggle, bound("pressed", "pressed", "onChange", {}), "Bold"),
        h(Pagination, bound("page", "page", "onChange", { pages: 9 })),
        h(DataTable, { key: "rows", label: "Data", columns, rows, by, selected: state.rows, onSelectedChange: set("rows"), sort: state.sort, onSortChange: set("sort") }),
        h(MenuCheck, bound("checked", "checked", "onChange", {}), "Grid"),
        h(Combobox, bound("chips", "value", "onValueChange", { label: "Chips", options })),
        h(TraceStep, { key: "step", title: "Send the mail", state: state.step, onDecide: yes => put(old => ({ ...old, answers: [...old.answers, yes], step: "done" })) }),
        h(KitButton, { key: "ask", onClick: () => set("asking")(true) }, "Ask"),
        h(AlertDialog, { key: "sure", title: "Delete?", open: state.asking, busy: state.busy, confirmLabel: "Delete", cancelLabel: "Keep", onClose: () => set("asking")(false),
          onConfirm: () => put(old => ({ ...old, confirmed: old.confirmed + 1, busy: true })) }),
      ];
    }
    window.set = () => {}; createRoot(document.getElementById("app")).render(h(App));`,
  angular: `import "@angular/compiler"; import { Component, provideZonelessChangeDetection, signal } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser";
    import { AlertDialog, Calendar, ChatInput, ColorField, Combobox, Command, DataTable, KitButton, MenuCheck, NumberField, Pagination, RangeSlider, Select, Split, Tabs, TabsList, TabsTrigger, TagsInput, Toggle, ToggleGroup, TraceStep, Tree } from "./dist/angular/adapters/angular/index.js"; ${data}
    class App {
      state = window.state = { ...start }; options = options; words = words; tree = tree; columns = columns; rows = rows; by = by; items = signal(options);
      set(key, value) { this.state[key] = value; }
      send(text) { said.push(text); }
      typed(event) { if (event.key === "Tab") { event.preventDefault(); this.state.text = "/help me"; } }
      ask(typed) { this.items.set(matching(typed)); }
      answer(yes) { this.state.answers = [...this.state.answers, yes]; this.state.step = "done"; }
      confirm() { this.state.confirmed++; this.state.busy = true; }
    }
    Component({ selector: "app-root", imports: [AlertDialog, Calendar, ChatInput, ColorField, Combobox, Command, DataTable, KitButton, TraceStep, MenuCheck, NumberField, Pagination, RangeSlider, Select, Split, Tabs, TabsList, TabsTrigger, TagsInput, Toggle, ToggleGroup, Tree], template: \`
      <kit-chat-input label="Write" [value]="state.text" (valueChange)="set('text', $event)" (send)="send($event)" (key)="typed($event)"/>
      <kit-number-field label="Count" [value]="state.number" (valueChange)="set('number', $event)"/>
      <kit-toggle-group label="Group" [options]="words" [value]="state.group" (valueChange)="set('group', $event)"/>
      <kit-select label="Many" [options]="options" [value]="state.many" (valueChange)="set('many', $event)"/>
      <kit-command label="Find" [items]="items()" (query)="ask($event)" (picked)="set('picked', $event.value)"/>
      <kit-tags-input label="Tags" [value]="state.tags" (valueChange)="set('tags', $event)"/>
      <kit-range-slider label="Range" [value]="state.range" (valueChange)="set('range', $event)"/>
      <kit-calendar label="Span" [range]="state.days" min="2026-03-01" max="2026-03-31" (rangeChange)="set('days', $event)"/>
      <kit-calendar label="Day" [value]="state.day" (valueChange)="set('day', $event)"/>
      <kit-color-field label="Colour" [alpha]="false" [value]="state.color" (valueChange)="set('color', $event)"/>
      <kit-tree label="Things" [items]="tree" [expanded]="state.open" (expandedChange)="set('open', $event)"/>
      <kit-split label="Split" [value]="state.split" (valueChange)="set('split', $event)">left</kit-split>
      <kit-tabs [value]="state.tab" (valueChange)="set('tab', $event)"><kit-tabs-list><button kitTabsTrigger value="a">Tab a</button><button kitTabsTrigger value="b">Tab b</button></kit-tabs-list></kit-tabs>
      <button kitToggle [pressed]="state.pressed" (pressedChange)="set('pressed', $event)">Bold</button>
      <kit-pagination [page]="state.page" [pages]="9" (pageChange)="set('page', $event)"/>
      <kit-data-table label="Data" [columns]="columns" [rows]="rows" [by]="by" [selected]="state.rows" (selectedChange)="set('rows', $event)" [sort]="state.sort" (sortChange)="set('sort', $event)"/>
      <button kitMenuCheck [checked]="state.checked" (checkedChange)="set('checked', $event)">Grid</button>
      <kit-combobox label="Chips" [options]="options" [value]="state.chips" (valueChange)="set('chips', $event)"/>
      <ul><li kitTraceStep title="Send the mail" [state]="state.step" (decide)="answer($event)"></li></ul>
      <button kitButton (click)="set('asking', true)">Ask</button>
      <kit-alert-dialog title="Delete?" [open]="state.asking" [busy]="state.busy" confirmLabel="Delete" cancelLabel="Keep" (openChange)="set('asking', $event)" (confirm)="confirm()"/>\` })(App);
    window.set = () => {};
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

/** In the page. `then` runs what it is given one after another as the events of a person arrive: what waits in a microtask
    (React and Solid draw there) is done in between, a frame or a timer (Angular draws there) is not. */
const hands = () => {
  window.then = async (...steps) => { for (const step of steps) { step(); await null; } };
  window.key = (target, key) => () => (target() ?? document.activeElement).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  window.type = (input, text) => () => { const field = input(); field.focus(); field.setSelectionRange(field.value.length, field.value.length); document.execCommand("insertText", false, text); };
  window.click = target => () => target()?.click(); // what a render took away takes no second tap
  window.one = selector => () => document.querySelector(selector);
  window.named = text => () => [...document.querySelectorAll("button")].find(button => button.textContent.trim() === text);
};

await frameworks("burst", fixtures, async (page, where) => {
  const wrong = [], settle = () => page.evaluate(() => new Promise(done => setTimeout(done, 100)));
  await page.evaluate(hands);
  await page.waitForFunction(() => document.querySelector(".kit-pages"));
  const is = async (what, act, read, expected) => {
    await page.evaluate(act).catch(error => { throw Error(where + what + ": " + error.message); }); await settle();
    const got = await page.evaluate(read);
    try { assert.deepEqual(got, expected); } catch { wrong.push(`${what}: ${JSON.stringify(got)} in place of ${JSON.stringify(expected)}`); }
  };
  const chat = () => page.evaluate(() => window.said.splice(0));
  await page.getByRole("textbox", { name: "Write" }).fill("Hello wor"); await settle();
  await is("the last letters and Enter in the chat field", () => then(type(one("textarea"), "ld"), key(one("textarea"), "Enter")), () => window.said.splice(0), ["Hello world"]);
  await is("Tab, which puts a command in, and Enter", () => then(key(one("textarea"), "Tab"), key(one("textarea"), "Enter")), () => window.said.splice(0), ["/help me"]);
  await is("two steps up", () => then(key(one("[role=spinbutton]"), "ArrowUp"), key(one("[role=spinbutton]"), "ArrowUp")), () => state.number, 7);
  await is("two toggles", () => then(click(named("One")), click(named("Two"))), () => [...state.group], ["a", "b"]);

  await page.getByRole("combobox", { name: "Many" }).click(); await settle();
  await is("two options of a multiple select", () => { const box = one(".kit-select [role=combobox]"); return then(key(box, "Home"), key(box, "Enter"), key(box, "ArrowDown"), key(box, "Enter")); }, () => [...state.many], ["a", "b"]);
  await page.keyboard.press("Escape"); await settle();
  await is("letters and Enter for a list from a server", () => { const field = one(".kit-command input"); return then(type(field, "be"), key(field, "Enter")); }, () => state.picked, "b");
  await page.getByRole("combobox", { name: "Find" }).fill(""); await settle();
  await is("two steps down a list of commands, then drawn", () => then(key(one(".kit-command input"), "ArrowDown"), key(one(".kit-command input"), "ArrowDown")),
    () => document.querySelector(".kit-command [data-active]").textContent.trim(), "gamma");
  await is("two tags", () => { const field = one(".kit-tags input"); return then(type(field, "red"), key(field, "Enter"), type(field, "tan"), key(field, "Enter")); }, () => [...state.tags], ["red", "tan"]);
  await is("two steps of a range", () => { const move = () => { const end = one(".kit-range input")(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(end, String(end.valueAsNumber + 1)); /* past React's own note of the value */ end.dispatchEvent(new InputEvent("input", { bubbles: true })); }; return then(move, move); },
    () => [...state.range], [22, 80]);
  await is("the two ends of a span of days", () => then(click(one('[aria-label=Span] [data-day="2026-03-10"]')), click(one('[aria-label=Span] [data-day="2026-03-12"]'))),
    () => [state.days.from, state.days.to], ["2026-03-10", "2026-03-12"]);
  await page.getByRole("button", { name: "Pick a colour" }).click(); await settle();
  await is("two steps in the colour area", () => then(key(one(".kit-color-area"), "ArrowLeft"), key(one(".kit-color-area"), "ArrowLeft")), () => state.color, "#ff0505");
  await page.keyboard.press("Escape"); await settle();
  await is("two branches opened", () => { const row = id => one(`[role=treeitem][data-id=${id}]`); row("fruit")().focus(); return then(key(row("fruit"), "ArrowRight"), key(row("tools"), "ArrowRight")); },
    () => [...state.open].sort(), ["fruit", "tools"]);
  await is("two steps of a split", () => then(key(one(".kit-split [role=separator]"), "ArrowRight"), key(one(".kit-split [role=separator]"), "ArrowRight")), () => state.split, 60);
  await is("a tab and back", () => then(click(named("Tab b")), click(named("Tab a"))), () => state.tab, "a");
  await is("a toggle twice", () => then(click(named("Bold")), click(named("Bold"))), () => state.pressed, false);
  await is("two pages on", () => { const next = one('.kit-pages [aria-label="Next page"]'); return then(click(next), click(next)); }, () => state.page, 3);
  await is("two rows chosen", () => { const nth = i => () => document.querySelectorAll(".kit-data tbody input")[i]; return then(click(nth(0)), click(nth(1))); }, () => [...state.rows].sort(), ["one", "two"]);
  await is("a column turned twice", () => then(click(one(".kit-data-sort")), click(one(".kit-data-sort"))), () => state.sort, { id: "name", down: true });
  await is("a menu's box twice", () => then(click(named("Grid")), click(named("Grid"))), () => state.checked, false);
  await is("two days to the right", () => { one('[aria-label=Day] [data-day="2026-03-10"]')().focus(); return then(key(() => null, "ArrowRight"), key(() => null, "ArrowRight")); },
    () => document.activeElement.dataset.day, "2026-03-12");
  await is("two chips taken back", () => { const field = one(".kit-combobox input"); field().focus(); return then(key(field, "Backspace"), key(field, "Backspace")); }, () => [...state.chips], []);
  await is("approved twice", () => then(click(named("Approve")), click(named("Approve"))), () => [...state.answers], [true]);
  await page.getByRole("button", { name: "Ask" }).click(); await settle();
  await is("confirmed twice", () => then(click(named("Delete")), click(named("Delete"))), () => state.confirmed, 1);
  assert.deepEqual(wrong, [], where);
});
