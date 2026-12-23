// The page of test/edges.browser.mjs: each section is one situation that went wrong once, here or in another kit.
import { For, Show, createSignal } from "solid-js";
import { render } from "solid-js/web";
import "../src/tokens.css";
import "../src/skins.css";
import * as k from "../src/index";
import { Dressed, undressed } from "./parts";

const cities = [{ value: "pl", label: "Berlin" }, { value: "de", label: "Bergen" }, { value: "fr", label: "Basel" }, { value: "no", label: "Oslo" }];
const [said, setSaid] = createSignal<readonly string[]>([]), say = (word: string) => { setSaid(all => [...all, word]); };
const [open, setOpen] = createSignal(""), [tick, setTick] = createSignal(0), [tall, setTall] = createSignal(20), [city, setCity] = createSignal<string>(), [many, setMany] = createSignal<string[]>([]), [found, setFound] = createSignal(cities), [day, setDay] = createSignal<string>();
const [page, setPage] = createSignal(1), [high, setHigh] = createSignal<string>(), [sort, setSort] = createSignal(1), [slides, setSlides] = createSignal(1), [older, setOlder] = createSignal(0), [news, setNews] = createSignal(""), [output, setOutput] = createSignal("a"), [side, setSide] = createSignal(false), [code, setCode] = createSignal(""), [pressed, setPressed] = createSignal("a"), [busy, setBusy] = createSignal(false);
const [mine, setMine] = createSignal("mine"), [whole, setWhole] = createSignal<{ class?: string; title?: string; "data-n": number; hint?: string }>({ class: "one", title: "First", "data-n": 1 });
Object.assign(window, { undressed, mine: setMine, whole: setWhole, said: () => said(), forget: () => setSaid([]), tick: () => setTick(tick() + 1), tall: setTall, toast: k.toast, open: setOpen, high: setHigh, sort: setSort, slides: setSlides, older: setOlder, news: setNews, output: setOutput, side: setSide, busy: setBusy });
const live = () => cities.map(item => ({ ...item, label: item.label + " " + tick() })), rows = () => [1, 2, 3, 4, 5].map(id => ({ id, price: (id * sort()) % 7 }));

render(() => <main style={{ display: "grid", gap: "2rem", padding: "1rem", "grid-template-columns": "minmax(0,1fr)" }}>
  <section>
    <button type="button" onClick={() => setOpen("kept")}>Open kept</button><button type="button" id="other">Other</button>
    <k.Dialog open={open() === "kept"} outside title="Kept" closeLabel="Close" onKeyDown={event => say("key " + event.key)} onClose={() => say("asked")}><form method="dialog"><button type="submit">Send</button></form></k.Dialog>
    <button type="button" onClick={() => setOpen("free")}>Open free</button>
    <k.Dialog open={open() === "free"} title="Free" onClose={() => { setOpen(""); document.getElementById("other")!.focus(); }}><form method="dialog"><button type="submit">Done</button></form></k.Dialog>
    <button type="button" onClick={() => setOpen("nested")}>Open nested</button>
    <k.Dialog open={open() === "nested"} title="Nested" closeLabel="Close nested" onClose={() => setOpen("")}><p>Words</p></k.Dialog>
    <k.CommandDialog open={open() === "command"} label="Commands" onClose={() => setOpen("")} items={[{ value: "a", label: "Next window", onSelect: () => setOpen("nested") }]}/>
  </section>
  <section>
    <div style={{ height: tall() + "px" }}/>
    <k.Popover label="Panel" align="start" trigger={trigger => <button type="button" {...trigger}>Panel button</button>}><p>Plain words</p><button type="button" onClick={() => setOpen("nested")}>Window from panel</button></k.Popover>
    <k.Tooltip text="Tip" delay={0}><span><k.Popover label="Tipped" trigger={trigger => <button type="button" {...trigger}>Tipped button</button>}><p>Inside tipped</p></k.Popover></span></k.Tooltip>
    <k.HoverCard label="About" delay={0} card={<p>Card words</p>}><a href="#x">Hover me</a></k.HoverCard>
  </section>
  <section>
    <k.ActionMenu label="Live menu" actions={[{ id: "a", label: "New file " + tick() }, { id: "b", label: "New folder", icon: "x" }, { id: "c", label: "More", items: [{ id: "d", label: "Deep " + tick() }] }]}/><button type="button">After menu</button>
    <k.ActionMenu label="Named"><k.MenuGroup label="Sizes"><k.MenuCheck radio checked onChange={() => undefined}>Small</k.MenuCheck></k.MenuGroup><k.MenuLabel>Just words</k.MenuLabel></k.ActionMenu>
    <k.Menubar label="Top"><k.ActionMenu label="First menu" actions={[{ id: "a", label: "Alpha" }]}/><k.ActionMenu label="Second menu" actions={[{ id: "a", label: "Beta" }]}/></k.Menubar>
    <k.ContextMenu label="Pressed" actions={[{ id: "copy", label: "Copy it" }]}><button type="button" id="long" onClick={() => say("click under")}>Press long</button></k.ContextMenu>
  </section>
  <form id="form" onSubmit={event => { event.preventDefault(); say("sent " + new URLSearchParams([...new FormData(event.currentTarget)] as [string, string][])); }}>
    <k.Select label="Town" name="town" required placeholder="Choose" options={live()} value={city()} onValueChange={setCity} onClear={() => setCity(undefined)}/>
    <k.Combobox label="Found" options={found()} value={many()} onQuery={query => { say("query " + query); setFound(query === "os" ? cities.slice(3) : cities.slice(0, 2)); }} onValueChange={setMany} removeLabel={option => "Without " + option.label}/>
    <k.DatePicker label="Day" name="day" required class="mine" data-day-field="" value={day()} onValueChange={setDay} min="2026-05-02" max="2026-08-20" jump monthLabel="Miesiąc"/>
    <k.Segments label="Side" name="side" value={pressed()} options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} onChange={setPressed}/>
    <k.CodeField label="Digits" value={code()} onInput={setCode}/>
    <button type="submit">Send all</button></form>
  <section>
    <k.RadioGroup label="Stays" value="x" options={[{ value: "x", label: "X" }, { value: "y", label: "Y" }]} onChange={value => say("radio " + value)}/>
    <k.Toggle pressed={false} onClick={event => { say("own click"); event.preventDefault(); }} onChange={() => say("toggled")}>Guarded</k.Toggle>
    <k.Select label="Grouped" value={null} onValueChange={() => undefined} options={[{ value: "a", label: "Apple", group: "Fruit" }, { value: "b", label: "Beet", group: "Roots" }, { value: "c", label: "Cherry", group: "Fruit" }]}/>
  </section>
  <section data-theme="light"><div data-theme="dark"><div data-skin="neutral" id="dark-skin">Words</div></div><div data-skin="neutral" id="light-skin">Words<div data-theme="dark" id="dark-in-skin">Words</div></div></section>
  <section>
    <k.Alert title="Title" id="alert"><p>Some <strong>strong</strong> words</p></k.Alert>
    <k.Card tone="ghost" title="Ghost"><k.Card title="Inner" id="inner">Words</k.Card></k.Card>
    <k.Prose id="prose"><p>Text</p><k.CodeBlock title="Code" lines text={"one\ntwo"}/><k.Rows><k.Row title="Row"/></k.Rows></k.Prose>
    <k.Rows><k.Row title="Toned" detail="+3%" tone="up" id="toned"/></k.Rows>
  </section>
  <section>
    <k.DataTable label="Later" rows={rows()} by={row => row.id} height={high()} rowHeight={30} style="outline-width:3px" allLabel="Wszystkie" selected={new Set()} onSelectedChange={() => undefined} sort={{ id: "price" }}
      rowProps={row => ({ "data-price": row().price, class: row().price > 3 ? "dear" : "cheap" })}
      columns={[{ id: "id", head: "Id", cell: row => <button type="button">Item {row().id}</button> }, { id: "price", head: "Price", cell: row => row().price, sort: row => row.price }]}/>
    <k.Pagination page={page()} pages={3} onChange={setPage}/>
    <k.BarChart label="Bars" bars={[{ label: "a", value: 1 }, { label: "b", value: 2 }]} onKeyDown={event => say("bar " + event.key)}/>
    <k.Carousel label="Slides"><For each={Array.from({ length: slides() }, (_, index) => index)}>{item => <div style={{ height: "40px" }}>{"Slide " + item}</div>}</For></k.Carousel>
    <k.Accordion items={[{ id: "f1", title: "Fold " + tick(), body: "Body one" }, { id: "f2", title: "Second fold", body: "Body two" }]}/>
    <k.Accordion single><k.Fold title="Own one">Own body one</k.Fold><k.Fold title="Own two">Own body two</k.Fold></k.Accordion>
    <k.Sidebar label="Places" open={side()} onClose={() => setSide(false)} data-mine="yes" style={{ "--kit-sidebar-height": "100px" }}><k.NavItem href="#a">Home</k.NavItem></k.Sidebar>
  </section>
  <div style={{ height: "240px", display: "grid" }}><k.ChatLog label="Talk"><button type="button">Older</button>
    <For each={Array.from({ length: older() }, (_, index) => older() - index)}>{item => <k.Bubble>{"Older " + item}</k.Bubble>}</For><For each={Array.from({ length: 20 }, (_, index) => index)}>{item => <k.Bubble>{"Message " + item}</k.Bubble>}</For><Show when={news()}><k.Bubble>{news()}</k.Bubble></Show></k.ChatLog></div>
  <k.Trace title="Steps" open state="done" labels={{ done: "gotowe" }}><k.TraceStep title="Call" open output={output()}/></k.Trace>
  <section class="kit-stack"><Dressed live={mine()}/></section>
  <section id="whole" class="kit-stack"><k.Card {...whole()}>Words</k.Card><k.TextField {...whole()} label="Whole"/><k.KitButton {...whole()}>Whole</k.KitButton><k.NavItem {...whole()} href="#w">Whole</k.NavItem><k.KitLink {...whole()} href="#w">Whole</k.KitLink>
    <k.Checkbox {...whole()} checked onChange={() => say("kept")}>Whole</k.Checkbox><k.Stat {...whole()} label="Whole" value="1"/><k.Progress {...whole()} label="Whole" value={30}/><k.Bubble {...whole()}>Whole</k.Bubble><k.Fold {...whole()} title="Whole">Whole</k.Fold><k.CheckIcon {...whole()}/><k.Avatar {...whole()} name="Whole"/></section>
  <section style={{ width: "240px" }}><button type="button" onClick={() => setMine(mine() === "wide" ? "mine" : "wide")}>Widen</button>
    <k.Table label="Quotes" head={<tr><th>Name</th><th>Units</th></tr>} parts={{ table: { style: { "min-width": mine() === "wide" ? "540px" : "0" } } }}><tr><td>Alpha</td><td>1</td></tr></k.Table></section>
  <section><k.Tabs value="off"><k.TabsList aria-label="Off first"><k.TabsTrigger value="on">On</k.TabsTrigger><k.TabsTrigger value="off" disabled>Off</k.TabsTrigger></k.TabsList></k.Tabs></section>
  <k.ChatInput label="Write" value="Hello" onInput={() => undefined} onSend={() => say("sent")} disabled={busy()}/>
  <k.Toaster limit={2} time={400} onPointerEnter={() => say("over")}/>
</main>, document.getElementById("app")!);
