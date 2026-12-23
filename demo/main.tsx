// Every block on one page, built only from the kit. The numbers are made up; the behaviour is real.
import { For, Show, createMemo, createSignal, onCleanup, onMount, type JSX } from "solid-js";
import { createStore } from "solid-js/store";
import { render } from "solid-js/web";
import { createSolidStore } from "@adsq/solid-signal-store";
import "../src/tokens.css";
import "../src/skins.css";
import "./demo.css";
import { Accordion, ActionMenu, Alert, AlertDialog, AspectRatio, Attachment, Avatar, Badge, BarChart, Breadcrumb, Bubble, ButtonGroup, Calendar, Card, Carousel, ChatInput, ChatLog, Checkbox, CodeBlock, CodeField, Coin, Combobox, CommandDialog, ContextMenu, CopyIcon,
  DataTable, DatePicker, Dialog, DotMeter, DotStrip, Empty, Fact, Facts, Field, FoldCard, HoverCard, InboxIcon, InputGroup, Kbd, KitButton, KitLink, LineChart, MenuCheck, MenuIcon, MenuItem, MenuLabel, MenuLine, Menubar, Message, MoreIcon, NavGroup, NavItem, Notifications, Pagination,
  PlusIcon, Popover, Progress, Prose, Questionnaire, RadioGroup, RingDial, Row, Rows, ScrollArea, SearchIcon, Segments, Select, SelectField, Separator, Sheet, Sidebar, Skeleton, Slider, SlidersIcon, Sparkline, Spinner, Split, StarIcon, Stat, StatusDot, SubMenu, Switch, Table, Tabs, TabsList, TabsPanel,
  TabsTrigger, TextAreaField, TextField, Toaster, Toggle, ToggleGroup, Tooltip, Trace, TraceStep, VirtualList, Wait, toast, today, type Column, type DayRange, type StepState } from "../src/index";

const day = Array.from({ length: 96 }, (_, i) => ({ time: Date.UTC(2026, 0, 5) + i * 900_000, value: 10_000 + Math.sin(i / 9) * 120 + Math.sin(i / 3.1) * 36 + i * 3 }));
const money = (value: number) => value.toLocaleString("en", { maximumFractionDigits: 0 }), signed = (value: number) => (value > 0 ? "+" : "") + value.toFixed(2) + "%";
const coins = [["BTC", "0.42", "18,240", 2.4], ["ETH", "3.10", "6,020", -1.1], ["SOL", "41", "4,310", 5.8]] as const;
const cities = [["pl", "Łódź", "Europe"], ["de", "Berlin", "Europe"], ["fr", "Paris", "Europe"], ["jp", "Tokyo", "Asia"], ["sg", "Singapore", "Asia"], ["us", "New York", "Americas"], ["br", "São Paulo", "Americas"]].map(([value, label, group]) => ({ value: value!, label: label!, group }));

/** Ten thousand live records in Solid's own store: only the numbers that change are written. */
function Market() {
  type Quote = { id: number; name: string; price: number; change: number; volume: number };
  const names = ["BTC", "ETH", "SOL", "XRP", "ADA", "DOGE", "DOT", "LINK", "AVAX", "LTC"];
  const [rows, set] = createStore<Quote[]>(Array.from({ length: 10_000 }, (_, id) => ({ id, name: names[id % 10]! + (id < 10 ? "" : "-" + (id / 10 | 0)), price: 20 + id * 7.3 % 900, change: Math.sin(id) * 6, volume: (id * 7919) % 90_000 })));
  const [chosen, choose] = createSignal<ReadonlySet<string | number>>(new Set<string | number>()), [live, setLive] = createSignal(true);
  const columns: Column<Quote>[] = [
    { id: "name", head: "Market", cell: row => row().name, sort: row => row.name, width: "8rem" },
    { id: "price", head: "Price", cell: row => row().price.toFixed(2), sort: row => row.price },
    { id: "change", head: "Change", cell: row => <b data-tone={row().change < 0 ? "down" : "up"}>{signed(row().change)}</b>, sort: row => row.change },
    { id: "volume", head: "Volume", cell: row => money(row().volume), sort: row => row.volume },
    { id: "more", head: "", label: "Actions", width: "3.4rem", cell: row => <ActionMenu label={"Actions for " + row().name} triggerContent={<MoreIcon/>} triggerProps={{ look: "icon" }} actions={[{ id: "alert", label: "Set an alert", onSelect: () => toast("Alert set", { text: row().name }) }, { id: "copy", label: "Copy name", icon: <CopyIcon/> }, { id: "drop", label: "Remove", tone: "down", line: true }]}/> },
  ];
  onMount(() => { let tick = 0; const timer = setInterval(() => { if (!live()) return; tick++; for (let i = tick % 5; i < 200; i += 5) set(i, quote => ({ price: quote.price * (1 + Math.sin(tick * i) / 400), change: quote.change + Math.sin(tick + i) / 20 })); }, 400); onCleanup(() => clearInterval(timer)); });
  return <Card class="wide" id="data" eyebrow="DataTable · 10,000 live rows" title="Market" hint="Only the rows in view are in the page. Sort, choose, scroll." actions={<Switch checked={live()} onChange={setLive}>Live</Switch>} footer={`${chosen().size} chosen`}>
    <DataTable label="Market" rows={rows} by={row => row.id} columns={columns} height="22rem" rowHeight={42} selected={chosen()} onSelectedChange={choose} selectLabel={row => row.name}/></Card>;
}

/** The parts of a chat, with a made-up answer. Any stream can write the same signals. */
function Chat() {
  const [text, write] = createSignal(""), [said, say] = createStore<{ from: "me" | "plain"; words: string; steps?: { title: string; state: StepState; note?: string; input?: string; output?: string }[]; busy?: boolean }[]>([
    { from: "me", words: "How did my portfolio do this week?" },
    { from: "plain", words: "It is up 3.1%. SOL did most of it, ETH took a little back.", steps: [{ title: "Read positions", state: "done", note: "120 ms", input: '{ "account": "main" }', output: '{ "positions": 3 }' }, { title: "Search prices", state: "done", note: "1.4 s", input: '{ "symbols": ["BTC", "ETH", "SOL"] }' }] },
  ]);
  let timer = 0; onCleanup(() => clearInterval(timer));
  const send = (words: string) => {
    write(""); const at = said.length + 1, answer = "Nothing unusual. Volume is close to its weekly average, and no alert is near its price.".split(" "); let step = 0;
    say(all => [...all, { from: "me", words }, { from: "plain", words: "", busy: true, steps: [{ title: "Check alerts", state: "running", input: '{ "active": true }' }] }]);
    timer = window.setInterval(() => { step++; if (step === 6) say(at, "steps", 0, { state: "done", note: "0.6 s", output: '{ "near": 0 }' }); if (step > 6) say(at, "words", now => now + (now ? " " : "") + answer[step - 7]); if (step - 6 >= answer.length) { say(at, "busy", false); clearInterval(timer); } }, 90);
  };
  return <Card class="wide" id="chat" eyebrow="ChatLog · Bubble · Trace · ChatInput" title="Chat"><div class="demo-chat">
    <ChatLog label="Conversation"><For each={said}>{message => <Bubble from={message.from} busy={message.busy} author={message.from === "me" ? undefined : "Atlas"} lead={message.from === "me" ? undefined : <Avatar name="Atlas"/>}>
      <Show when={message.steps}><Trace title={message.steps!.length === 1 ? "1 step" : message.steps!.length + " steps"} open state={message.steps!.some(step => step.state === "running") ? "running" : "done"}><For each={message.steps}>{step => <TraceStep title={step.title} state={step.state} note={step.note} input={step.input} output={step.output}/>}</For></Trace></Show>
      <p>{message.words}</p></Bubble>}</For></ChatLog>
    <ChatInput label="Write a message" value={text()} onInput={write} onSend={send} busy={said.at(-1)?.busy} onStop={() => { clearInterval(timer); say(said.length - 1, "busy", false); }} above={<Attachment name="positions.csv" note="4 kB" icon={<InboxIcon/>} onRemove={() => {}}/>} tools={<><KitButton look="icon" aria-label="Attach a file"><PlusIcon/></KitButton><KitButton look="chip">Fast model</KitButton></>}/></div></Card>;
}

const Group = (props: { id: string; title: string; children: JSX.Element }) => <><h2 id={props.id}>{props.title}</h2><div class="demo-grid">{props.children}</div></>;

function Demo() {
  // The page's own state is in Solid Signal Store: every field is a signal, and the blocks take it as it is.
  const { store: s } = createSolidStore({ theme: new URLSearchParams(location.search).get("theme") === "light" ? "light" : "dark", skin: new URLSearchParams(location.search).get("skin") ?? "default", corner: -1, place: "start", side: "buy", size: 40, open: "", menu: false, slim: false, page: 4, on: true, agree: false, plan: "pro", style: ["bold"] as string[], city: null as string | null, many: ["pl", "jp"] as string[], code: "", due: undefined as string | undefined, trip: { from: "2026-05-04", to: "2026-05-13" } as DayRange, compact: true, sort: "new" }, "demo"), d = s.$draft;
  const [notices, setNotices] = createSignal([{ id: "a", title: "Order filled", note: "0.05 BTC at 47,050", unread: true }, { id: "b", title: "Price alert", note: "SOL is above 110", unread: true }]);
  const own = createMemo(() => s.corner() < 0 ? {} : { "--card-corner": s.corner() + "px", "--kit-control-radius": s.corner() * .6 + "px", "--kit-segment-radius": s.corner() * .6 + "px", "--kit-item-radius": s.corner() * .4 + "px" });
  const keys = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key === "k") { event.preventDefault(); d.open = "command"; } };
  onMount(() => { document.addEventListener("keydown", keys); onCleanup(() => document.removeEventListener("keydown", keys)); });
  const places = [["start", "Look", SlidersIcon], ["forms", "Forms", PlusIcon], ["overlays", "Windows and menus", InboxIcon], ["records", "Data", SearchIcon], ["talk", "Chat", StarIcon], ["states", "States", InboxIcon]] as const;
  return <div class="demo" data-theme={s.theme()} data-skin={s.skin()} style={own()}>
    <Sidebar label="Blocks" slim={s.slim()} open={s.menu()} onClose={() => { d.menu = false; }} header={<strong>{s.slim() ? "SK" : "Solid Kit"}</strong>} footer={<KitButton look="quiet" onClick={() => { d.slim = !s.slim(); }}>{s.slim() ? "→" : "Only icons"}</KitButton>}>
      <NavGroup title="Blocks"><For each={places}>{([id, name, Icon]) => <NavItem href={"#" + id} icon={<Icon/>} active={s.place() === id} onClick={() => { d.menu = false; d.place = id; }}>{name}</NavItem>}</For></NavGroup></Sidebar>
    <main>
      <header><KitButton class="demo-menu" look="icon" aria-label="Menu" onClick={() => { d.menu = true; }}><MenuIcon/></KitButton><div><Breadcrumb items={[{ label: "Kit", href: "#" }, { label: "Blocks", href: "#" }, { label: "Everything" }]}/><h1>Solid Kit</h1></div>
        <KitButton onClick={() => { d.open = "command"; }}><SearchIcon/><span class="demo-find">Find <Kbd>⌘K</Kbd></span></KitButton>
        <Notifications label="Notifications" unreadLabel={count => `Notifications, ${count} unread`} items={notices()} empty="You are caught up" actions={<KitButton look="quiet" onClick={() => setNotices([])}>Clear</KitButton>}/></header>

      <Group id="start" title="Look">
        <Card class="full" eyebrow="Tokens · skins" title="One look for everything" hint="Every block reads the same variables. Change them here, or on any element."><div class="demo-line">
          <Segments label="Theme" look="track" value={s.theme()} onChange={value => { d.theme = value; }} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]}/>
          <Segments label="Skin" look="track" value={s.skin()} onChange={value => { d.skin = value; d.corner = -1; }} options={["default", "neutral", "soft", "terminal"].map(value => ({ value, label: value[0]!.toUpperCase() + value.slice(1) }))}/>
          <Slider class="demo-slider" label="Corners" min={0} max={32} value={s.corner() < 0 ? 20 : s.corner()} text={s.corner() < 0 ? "of the skin" : s.corner() + " px"} onInput={value => { d.corner = value; }}/></div></Card>
        <Card class="wide" eyebrow="LineChart" title="Balance" actions={<Badge tone="up">+3.1%</Badge>} hint="Crosshair, keyboard arrows and a base line."><LineChart points={day} base={10_000} label="Balance over a day" format={money} tone="up"/></Card>
        <Card title="Shares" eyebrow="RingDial"><RingDial label="Shares" shares={[{ label: "Cash", value: 52, color: "var(--ink)" }, { label: "BTC", value: 30, color: "var(--accent)" }, { label: "ETH", value: 18, color: "var(--positive)" }]}><Stat label="Total" value="28,570" size="l"/></RingDial></Card>
        <Card title="Holdings" eyebrow="Rows · Coin · Sparkline"><Rows label="Holdings"><For each={coins}>{([name, units, value, change], index) => <Row lead={<Coin symbol={name + "USDT"}/>} title={name} note={<>{units} <Sparkline tone={change > 0 ? "up" : "down"} values={day.slice(index() * 20, index() * 20 + 24).map(point => point.value * Math.sign(change))}/></>} value={value} detail={signed(change)} tone={change > 0 ? "up" : "down"}/>}</For></Rows></Card>
        <Card class="wide" title="Profit by day" eyebrow="BarChart"><BarChart signed label="Profit by day" format={value => signed(value)} bars={[["Mon", 1.2], ["Tue", -.6], ["Wed", 2.3], ["Thu", .7], ["Fri", -1.4], ["Sat", .3], ["Sun", 1.8]].map(([label, value]) => ({ label: label as string, value: value as number }))}/></Card>
      </Group>

      <Group id="forms" title="Forms">
        <Card title="New order" eyebrow="Segments · Field · Slider"><div class="demo-stack">
          <Segments label="Side" look="track" value={s.side()} onChange={value => { d.side = value; }} options={[{ value: "buy", label: "Buy", tone: "up" }, { value: "sell", label: "Sell", tone: "down" }]}/>
          <Field label="Amount" suffix="USDT" hint="Free: 9,420"><input inputmode="decimal" value="500"/></Field>
          <Slider label="Part of cash" min={0} max={100} value={s.size()} text={s.size() + "%"} onInput={value => { d.size = value; }}/>
          <KitButton look="solid" tone={s.side() === "buy" ? "up" : "down"} onClick={() => toast("Order sent", { tone: "up", text: "500 USDT of BTC" })}>{s.side() === "buy" ? "Buy" : "Sell"} BTC</KitButton></div></Card>
        <Card title="Account" eyebrow="TextField · Select · DatePicker"><div class="demo-stack">
          <TextField label="Email" type="email" placeholder="you@example.com" error={s.agree() ? undefined : "Agree to the terms first."}/>
          <Select label="City" options={cities} value={s.city()} onValueChange={value => { d.city = value; }} placeholder="Choose a city"/>
          <Combobox label="Offices" options={cities} value={s.many()} onValueChange={value => { d.many = value; }} placeholder="Type a city"/>
          <DatePicker label="Due" value={s.due()} onValueChange={value => { d.due = value; }} min={today()} placeholder="Pick a day" jump/></div></Card>
        <Card title="Choices" eyebrow="Checkbox · Switch · RadioGroup · Toggle"><div class="demo-stack">
          <Checkbox checked={s.agree()} onChange={value => { d.agree = value; }} hint="You can change it later.">I agree to the terms</Checkbox><Checkbox indeterminate>Some of them</Checkbox>
          <Switch checked={s.on()} onChange={value => { d.on = value; }} hint="Email and push">Price alerts</Switch><Separator label="Plan"/>
          <RadioGroup label="Plan" value={s.plan()} onChange={value => { d.plan = value; }} options={[{ value: "free", label: "Free", hint: "One account" }, { value: "pro", label: "Pro", hint: "Everything" }, { value: "team", label: "Team", disabled: true }]}/>
          <ToggleGroup label="Style" value={s.style()} onChange={value => { d.style = value; }} options={[{ value: "bold", label: <b>B</b> }, { value: "italic", label: <i>I</i> }, { value: "under", label: <u>U</u> }]}/></div></Card>
        <Card title="Details" eyebrow="TextArea · Code · SelectField"><div class="demo-stack">
          <TextAreaField label="Note" grow rows={2} placeholder="It grows with the text" hint="Plain text."/><CodeField label="Code from the message" value={s.code()} onInput={value => { d.code = value; }} onComplete={() => toast("Code accepted", { tone: "up" })}/>
          <SelectField label="Native list"><option>Daily</option><option>Weekly</option></SelectField><ButtonGroup label="Search"><InputGroup icon={<SearchIcon/>}><input aria-label="Search" placeholder="Search"/></InputGroup><KitButton>Go</KitButton></ButtonGroup></div></Card>
        <Card title="Trip" eyebrow="Calendar · range"><Calendar range value={s.trip()} onValueChange={value => { d.trip = value; }} label="Trip"/></Card>
        <Questionnaire eyebrow="Questionnaire" questions={[{ id: "goal", title: "What do you want to do first?", options: [{ value: "track", label: "Track a portfolio" }, { value: "trade", label: "Trade", hint: "With real money" }], own: "Something else" }, { id: "tools", title: "What do you use now?", many: true, optional: true, options: [{ value: "sheet", label: "A spreadsheet" }, { value: "app", label: "Another app" }] }]} onDone={answers => toast("Thank you", { text: Object.keys(answers).length + " answers" })}/>
      </Group>

      <Group id="overlays" title="Windows and menus">
        <Card title="Buttons" eyebrow="KitButton · KitLink"><div class="demo-stack">
          <div class="demo-line"><KitButton look="solid">Main</KitButton><KitButton>Soft</KitButton><KitButton look="quiet">Quiet</KitButton><Tooltip text="Finds anything by name"><KitButton look="icon" aria-label="Search"><SearchIcon/></KitButton></Tooltip></div>
          <div class="demo-line"><KitButton look="chip">Chip</KitButton><KitButton look="chip" tone="down">Close</KitButton><KitLink href="#" arrow>All markets</KitLink><Toggle pressed={s.compact()} onChange={value => { d.compact = value; }}>Compact</Toggle></div>
          <ButtonGroup label="Range"><KitButton>Day</KitButton><KitButton>Week</KitButton><KitButton>Month</KitButton></ButtonGroup><Pagination page={s.page()} pages={20} onChange={page => { d.page = page; }}/></div></Card>
        <Card title="Windows" eyebrow="Dialog · Sheet · AlertDialog · Popover"><div class="demo-line">
          <KitButton onClick={() => { d.open = "dialog"; }}>Dialog</KitButton><KitButton onClick={() => { d.open = "sheet"; }}>Sheet</KitButton><KitButton onClick={() => { d.open = "drawer"; }}>Drawer</KitButton><KitButton tone="down" onClick={() => { d.open = "alert"; }}>Ask first</KitButton>
          <Popover label="Filter" align="start" trigger={open => <KitButton {...open}><SlidersIcon/>Filter</KitButton>}>{close => <div class="demo-stack"><TextField label="From" type="number"/><TextField label="To" type="number"/><KitButton look="solid" onClick={close}>Apply</KitButton></div>}</Popover>
          <HoverCard label="About Atlas" card={<Row lead={<Avatar name="Atlas"/>} title="Atlas" note="Watches the market for you"/>}><KitLink href="#">@atlas</KitLink></HoverCard>
          <KitButton onClick={() => { const work = new Promise<void>(done => setTimeout(done, 1500)); void toast.promise(work, { loading: "Saving…", done: "Saved", failed: "Not saved" }); }}>Toast</KitButton></div></Card>
        <Card title="Menus" eyebrow="ActionMenu · Menubar · ContextMenu"><div class="demo-stack">
          <Menubar label="Editor"><ActionMenu label="File"><MenuItem note="⌘N">New</MenuItem><SubMenu label="Open recent"><MenuItem>notes.md</MenuItem><MenuItem>plan.md</MenuItem></SubMenu><MenuLine/><MenuItem tone="down">Delete</MenuItem></ActionMenu>
            <ActionMenu label="View"><MenuCheck checked={s.compact()} onChange={value => { d.compact = value; }}>Compact</MenuCheck><MenuLabel>Sort</MenuLabel><For each={["new", "old"]}>{value => <MenuCheck radio checked={s.sort() === value} onChange={() => { d.sort = value; }}>{value === "new" ? "Newest first" : "Oldest first"}</MenuCheck>}</For></ActionMenu><ActionMenu label="Help" actions={[{ id: "keys", label: "Keys", note: "?" }, { id: "about", label: "About" }]}/></Menubar>
          <ContextMenu label="Area" actions={[{ id: "copy", label: "Copy", icon: <CopyIcon/>, note: "⌘C" }, { id: "more", label: "Share", items: [{ id: "link", label: "Link" }, { id: "mail", label: "Mail" }] }]}><div class="demo-area">Press the right button here</div></ContextMenu></div></Card>
        <Card title="Tabs" eyebrow="Tabs · Accordion"><Tabs defaultValue="one"><TabsList aria-label="Example" data-look="line"><TabsTrigger value="one">Overview</TabsTrigger><TabsTrigger value="two">Trades</TabsTrigger><TabsTrigger value="three" disabled>Off</TabsTrigger></TabsList>
          <TabsPanel value="one"><Accordion single items={[{ id: "q1", title: "Is it fast?", body: "Only what changed is written.", open: true }, { id: "q2", title: "Can I restyle it?", body: "Classes, styles, parts and variables." }]}/></TabsPanel><TabsPanel value="two">Trades</TabsPanel></Tabs></Card>
      </Group>

      <Group id="records" title="Data">
        <Market/>
        <Card title="Orders" eyebrow="Table · stack"><Table label="Orders" stack head={<tr><th>Pair</th><th data-left>Type</th><th>Price</th><th>Filled</th></tr>}><For each={coins}>{([name, , value, change]) => <tr><th data-label="Pair">{name} / USDT</th><td data-left data-label="Type">Limit</td><td data-label="Price">{value}</td><td data-label="Filled" data-tone={change > 0 ? "up" : "down"}>{signed(change)}</td></tr>}</For></Table></Card>
        <Card title="Long list" eyebrow="VirtualList · 5,000 rows"><VirtualList label="People" height="15rem" size={56} by={item => item} of={Array.from({ length: 5000 }, (_, index) => index)}>{item => <Row lead={<Avatar name={String.fromCharCode(65 + item() % 26) + item() % 10}/>} title={"Person " + (item() + 1)} note="Online"/>}</VirtualList></Card>
        <Card title="Files" eyebrow="Split · ScrollArea · Prose"><Split class="demo-split" label="Width of the list" value={38} first={<ScrollArea label="Files"><Rows><For each={["readme.md", "plan.md", "todo.md"]}>{name => <Row title={name}/>}</For></Rows></ScrollArea>} second={<Prose class="demo-prose"><h3>Plan</h3><p>Text gets the <code>Prose</code> look.</p><ul><li>Lists</li><li>Quotes</li></ul></Prose>}/></Card>
        <Card title="News" eyebrow="Carousel · AspectRatio"><Carousel label="News" style={{ "--kit-slide": "80%" }}><For each={["One", "Two", "Three", "Four"]}>{name => <AspectRatio ratio={16 / 9} class="demo-slide">{name}</AspectRatio>}</For></Carousel></Card>
      </Group>

      <Group id="talk" title="Chat"><Chat/>
        <Card title="How it got there" eyebrow="Trace · any steps"><Trace title="Research" open state="running" note="12 s"><TraceStep title="Think" note="2 s">Which figures matter for this question?</TraceStep><TraceStep title="Read the web" note="3 pages"><Rows><Row title={<KitLink href="#">Market report</KitLink>}/><Row title={<KitLink href="#">Exchange notes</KitLink>}/></Rows></TraceStep><TraceStep title="Run the tests" state="failed" note="0.8 s" output="1 of 24 failed: price is stale"/><TraceStep title="Read prices again" state="running" input={'{ "fresh": true }'}/><TraceStep title="Write the answer" state="waiting"/></Trace></Card></Group>

      <Group id="states" title="States">
        <Card title="Signals" eyebrow="DotMeter · DotStrip · Progress"><div class="demo-stack"><DotMeter label="Progress" value={62}/><DotMeter label="Buyers and sellers" split value={57}/><DotMeter label="Price in its range" at value={34}/><DotStrip busy/><Progress label="Upload" value={64}/><Progress label="Working"/></div></Card>
        <Card title="Waiting" eyebrow="Skeleton · Spinner · Wait"><div class="demo-stack"><div class="demo-line"><Spinner label="Loading"/><StatusDot status="online"/><StatusDot status="busy"/><StatusDot status="offline"/></div><Skeleton lines={3}/><Skeleton style={{ height: "4rem" }}/><Wait label="Reading prices"/></div></Card>
        <Card title="Messages" eyebrow="Alert · Message · Empty"><div class="demo-stack"><Alert icon={<InboxIcon/>} title="A new version is ready" actions={<KitButton look="chip">Reload</KitButton>}>It takes a second.</Alert><Message tone="up">Order filled.</Message><Message tone="down">The price moved. Try again.</Message><Empty icon={<InboxIcon/>} title="Nothing here">New messages appear on their own.</Empty></div></Card>
        <Card title="Facts" eyebrow="Facts · CodeBlock"><Facts><Fact label="Status" value={<span class="demo-line"><StatusDot status="online"/>Live</span>}/><Fact label="Spread" value="0.01"/><Fact label="Change" value="+2.4%" tone="up"/></Facts><CodeBlock title="Install" lines>{'npm install solid-js\nnpm run demo'}</CodeBlock></Card>
        <FoldCard title="Folds" badge={<Badge>3</Badge>} open><Message tone="up">Order filled.</Message></FoldCard>
        <Card tone="accent" title="Author" eyebrow="Avatar · tone accent"><div class="demo-line"><Avatar name="Atlas"/><Stat label="Atlas" value="128" detail="messages" size="s"/></div></Card>
      </Group>
    </main>
    <Dialog open={s.open() === "dialog"} title="Close BTC?" description="The position closes at the market price." closeLabel="Close" onClose={() => { d.open = ""; }} footer={<><KitButton onClick={() => { d.open = ""; }}>Keep it</KitButton><KitButton look="solid" onClick={() => { d.open = ""; }}>Close it</KitButton></>}><Facts><Fact label="Amount" value="0.05 BTC"/><Fact label="Result" value="+2.4%" tone="up"/></Facts></Dialog>
    <Sheet open={s.open() === "sheet"} title="Filters" closeLabel="Close" onClose={() => { d.open = ""; }}><div class="demo-stack"><Select label="City" options={cities} value={s.city()} onValueChange={value => { d.city = value; }}/><Switch checked={s.on()} onChange={value => { d.on = value; }}>Only live</Switch></div></Sheet>
    <Sheet side="bottom" open={s.open() === "drawer"} title="Share" closeLabel="Close" onClose={() => { d.open = ""; }}><Rows><Row title="Link"/><Row title="Mail"/></Rows></Sheet>
    <AlertDialog open={s.open() === "alert"} title="Delete the account?" description="This cannot be undone." tone="down" cancelLabel="Cancel" confirmLabel="Delete" onClose={() => { d.open = ""; }} onConfirm={() => { d.open = ""; toast("Deleted", { tone: "down" }); }}/>
    <CommandDialog open={s.open() === "command"} label="Find a page or an action" onClose={() => { d.open = ""; }} items={[...places.map(([id, label, Icon]) => ({ value: id, label, icon: <Icon/>, group: "Pages", onSelect: () => { location.hash = id; d.place = id; } })), { value: "theme", label: "Change the theme", keys: "T", group: "Actions", words: "dark light colour", onSelect: () => { d.theme = s.theme() === "dark" ? "light" : "dark"; } }]}/>
    <Toaster/>
  </div>;
}
render(() => <Demo/>, document.getElementById("app")!);
