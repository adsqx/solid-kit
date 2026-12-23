// The page of test/blocks.browser.mjs. Its state is in Solid's own store and in Solid Signal Store on purpose:
// the blocks take plain values and functions, so any of them works.
import { For, createSignal } from "solid-js";
import { createStore } from "solid-js/store";
import { render } from "solid-js/web";
import { createSolidStore } from "@adsq/solid-signal-store";
import "../src/tokens.css";
import * as k from "../src/index";

const cities = [{ value: "pl", label: "Łódź" }, { value: "de", label: "Berlin" }, { value: "fr", label: "Paris" }, { value: "br", label: "Brno", disabled: true }, { value: "bg", label: "Bergen" }];
const { store: s } = createSolidStore({ open: "", said: "", city: "de" as string | null, many: ["pl"] as string[], day: undefined as string | undefined, trip: {} as k.DayRange, code: "", check: false, sort: "new", split: 50, slide: 0, sent: "" }, "blocks-test"), d = s.$draft;
const say = (text: string) => { d.said = text; };
type Row = { id: number; name: string; price: number };
const [rows, setRows] = createStore<Row[]>(Array.from({ length: 5000 }, (_, id) => ({ id, name: "Row " + id, price: (id * 7919) % 5000 })));
const [chosen, choose] = createSignal<ReadonlySet<string | number>>(new Set<string | number>()), [talk, setTalk] = createStore<{ id: number; words: string }[]>([]), [draft, setDraft] = createSignal(""), [busy, setBusy] = createSignal(false);
Object.assign(window, { due: (day: string) => { d.day = day; }, price: (at: number, price: number) => setRows(at, "price", price), talk: (words: string) => setTalk(all => [...all, { id: all.length, words }]), more: (words: string) => setTalk(talk.length - 1, "words", now => now + words), busy: setBusy, toast: k.toast });

render(() => <main style={{ display: "grid", gap: "2rem", padding: "1rem", "grid-template-columns": "minmax(0,1fr)" }}>
  <h1>Blocks</h1><output id="said">{s.said()}</output>
  <section id="windows">
    <For each={["dialog", "alert", "sheet", "drawer", "command"]}>{name => <k.KitButton onClick={() => { d.open = name; }}>{"Open " + name}</k.KitButton>}</For>
    <k.Dialog open={s.open() === "dialog"} outside title="Outer" description="About it" closeLabel="Close" onClose={() => { d.open = ""; }} footer={<k.KitButton onClick={() => k.toast("From a dialog")}>Say</k.KitButton>}>
      <k.Select label="City inside" options={cities} value={s.city()} onValueChange={value => { d.city = value; }}/></k.Dialog>
    <k.AlertDialog open={s.open() === "alert"} title="Delete?" description="For good" cancelLabel="Keep" confirmLabel="Delete" tone="down" onClose={() => { d.open = ""; say("kept"); }} onConfirm={() => { d.open = ""; say("deleted"); }}/>
    <k.Sheet open={s.open() === "sheet"} title="Side" closeLabel="Close" onClose={() => { d.open = ""; }}><p>Sheet</p></k.Sheet>
    <k.Sheet side="bottom" open={s.open() === "drawer"} title="Drawer" closeLabel="Close" onClose={() => { d.open = ""; }}><p>Drawer</p></k.Sheet>
    <k.CommandDialog open={s.open() === "command"} label="Find" onClose={() => { d.open = ""; }} items={[{ value: "home", label: "Home", group: "Pages", onSelect: () => say("home") }, { value: "set", label: "Settings", group: "Pages", onSelect: () => say("settings") }, { value: "theme", label: "Theme", words: "dark light", onSelect: () => say("theme") }]}/>
  </section>
  <form id="form" onSubmit={event => { event.preventDefault(); d.sent = [...new FormData(event.currentTarget)].map(([name, value]) => name + "=" + value).join("&"); }}>
    <k.Select label="City" name="city" options={cities} value={s.city()} onValueChange={value => { d.city = value; }}/>
    <k.Combobox label="Cities" name="cities" options={cities} value={s.many()} onValueChange={value => { d.many = value; }}/>
    <k.DatePicker label="Due" name="due" value={s.day()} min="2026-05-02" onValueChange={value => { d.day = value; }}/>
    <k.Checkbox name="agree" checked={s.check()} onChange={value => { d.check = value; }}>Agree</k.Checkbox>
    <k.CodeField label="Code" value={s.code()} length={4} onInput={value => { d.code = value; }} onComplete={value => say("code " + value)}/>
    <k.TextAreaField label="Note" grow rows={1}/>
    <button type="submit">Send form</button><output id="sent">{s.sent()}</output></form>
  <section id="menus">
    <k.Table label="Short table" head={<tr><th>A</th><th>B</th></tr>} style={{ "max-height": "6rem", overflow: "auto" }}><tr><td>1</td><td><k.ActionMenu label="Row menu" actions={[1, 2, 3, 4, 5, 6].map(item => ({ id: String(item), label: "Action " + item, onSelect: () => say("action " + item) }))}/></td></tr></k.Table>
    <k.Menubar label="Bar"><k.ActionMenu label="File"><k.MenuItem onSelect={() => say("new")}>New</k.MenuItem><k.SubMenu label="Recent"><k.MenuItem onSelect={() => say("one")}>One</k.MenuItem><k.MenuItem>Two</k.MenuItem></k.SubMenu></k.ActionMenu>
      <k.ActionMenu label="View"><k.MenuCheck checked={s.check()} onChange={value => { d.check = value; }}>Checked</k.MenuCheck></k.ActionMenu></k.Menubar>
    <k.ContextMenu label="Area" actions={[{ id: "copy", label: "Copy", onSelect: () => say("copy") }]}><div id="area" tabindex="0" style={{ height: "60px" }}>Area</div></k.ContextMenu>
    <k.Tooltip text="A hint"><button type="button">Hinted</button></k.Tooltip>
    <k.Popover label="Card" trigger={open => <button type="button" {...open}>Pop</button>}>{close => <button type="button" onClick={close}>Inside</button>}</k.Popover>
  </section>
  <k.Calendar label="Trip" range value={s.trip()} onValueChange={value => { d.trip = value; }} weekStart={1} off={day => day === "2026-05-06"}/><output id="trip">{s.trip().from}..{s.trip().to}</output>
  <k.KitButton onClick={() => { d.trip = { from: "2026-05-04" }; }}>Set trip</k.KitButton>
  <k.DataTable label="Data" rows={rows} by={row => row.id} height="300px" rowHeight={40} selected={chosen()} onSelectedChange={choose} selectLabel={row => row.name}
    columns={[{ id: "name", head: "Name", cell: row => <button type="button">{row().name}</button>, sort: row => row.name }, { id: "price", head: "Price", cell: row => row().price, sort: row => row.price }]}/><output id="chosen">{chosen().size}</output>
  <k.DataTable label="Paged" rows={rows.slice(0, 25)} by={row => row.id} pageSize={10} columns={[{ id: "name", head: "Name", cell: row => row().name }]}/>
  <k.VirtualList label="Long" of={rows} by={row => row.id} size={40} height="200px">{row => <k.Row title={row().name}/>}</k.VirtualList>
  <div style={{ height: "300px", display: "grid" }}><k.ChatLog label="Talk"><For each={talk}>{message => <k.Bubble from="them"><p>{message.words}</p></k.Bubble>}</For></k.ChatLog></div>
  <k.ChatInput label="Write" value={draft()} onInput={setDraft} onSend={text => { setDraft(""); say("sent " + text); }} busy={busy()} onStop={() => { setBusy(false); say("stopped"); }}/>
  <k.Split label="Divider" style={{ height: "100px" }} first={<p>One</p>} second={<p>Two</p>} value={s.split()} onChange={value => { d.split = value; }}/>
  <k.Carousel label="Slides" onChange={index => { d.slide = index; }}><For each={[1, 2, 3]}>{item => <div style={{ height: "60px" }}>{"Slide " + item}</div>}</For></k.Carousel><output id="slide">{s.slide()}</output>
  <k.Questionnaire questions={[{ id: "a", title: "First?", options: cities.slice(0, 2) }, { id: "b", title: "Second?", many: true, own: "Other", optional: true, options: cities.slice(0, 2) }]} onDone={answers => say(JSON.stringify(answers))}/>
  <k.Accordion single items={[{ id: "one", title: "One", body: "Body one" }, { id: "two", title: "Two", body: "Body two" }]}/>
  <k.CodeBlock title="Code" text="copied text"/>
  <k.Toaster/>
</main>, document.getElementById("app")!);
