// A console: choose one of many on the left, read about it on the right, act below. Made for the hud skin and works in any.
import { For, Match, Show, Switch as Choose, createMemo, createSignal, onCleanup } from "solid-js";
import { BackIcon, Checkbox, KitButton, LineChart, Loader, Progress, ScrollArea, Segments, Slider, Sparkline, Stat, Switch, Tabs, TabsList, TabsPanel, TabsTrigger, Tiles } from "./kit";

type Server = { value: string; label: string; kind: string; place: string; cores: number; memory: number; load: number; cost: number; days: number; values: number[] };
const day = 86_400_000, from = Date.UTC(2026, 10, 25), wave = (seed: number, base: number) => Array.from({ length: 30 }, (_, i) => Math.round(base + 14 * Math.sin(i / 2.6 + seed) + 8 * Math.sin(i * 1.7 + seed * 2)));
const servers: Server[] = [["Web 01", "web", "Warsaw", 8, 16, 62, 48, 212], ["Web 02", "web", "Warsaw", 8, 16, 41, 48, 212], ["Shop", "web", "Berlin", 16, 32, 73, 96, 90], ["Orders", "data", "Berlin", 12, 64, 55, 130, 341], ["Search", "data", "Paris", 16, 64, 38, 150, 58], ["Archive", "data", "Oslo", 4, 8, 12, 22, 704], ["Mail", "queue", "Warsaw", 4, 8, 29, 24, 133], ["Reports", "queue", "Paris", 8, 32, 66, 62, 17], ["Preview", "test", "Oslo", 2, 4, 9, 8, 3]]
  .map(([label, kind, place, cores, memory, load, cost, days], i) => ({ value: String(label).toLowerCase().replace(" ", "-"), label, kind, place, cores, memory, load, cost, days, values: wave(i, load as number) } as Server));
const kinds = [["all", "All"], ["web", "Web"], ["data", "Data"], ["queue", "Queues"], ["test", "Tests"]].map(([value, label]) => ({ value: value!, label: label! }));
const plans = [{ value: "small", eyebrow: "2 cores · 4 GB", label: "Small", hint: "€8 a month" }, { value: "medium", eyebrow: "8 cores · 16 GB", label: "Medium", hint: "€48 a month" }, { value: "large", eyebrow: "16 cores · 64 GB", label: "Large", hint: "€150 a month" }, { value: "own", eyebrow: "By agreement", label: "Own hardware", hint: "from €400 a month" }];
const steps = ["reading the settings", "building the image", "starting the servers", "moving the traffic over"];

export default function Console() {
  const [part, setPart] = createSignal("servers"), [kind, setKind] = createSignal("all"), [at, setAt] = createSignal("web-02"), [plan, setPlan] = createSignal("medium"), [backup, setBackup] = createSignal(true), [keep, setKeep] = createSignal(14), [done, setDone] = createSignal<number>();
  const server = createMemo(() => servers.find(item => item.value === at())!), shown = createMemo(() => servers.filter(item => kind() === "all" || item.kind === kind()));
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => { clearInterval(timer); setDone(undefined); }, start = () => { setDone(0); timer = setInterval(() => { const next = Math.min(100, done()! + 2 + Math.random() * 7); setDone(next); if (next === 100) clearInterval(timer); }, 240); };
  onCleanup(() => clearInterval(timer));
  return <Show when={done() === undefined} fallback={<main class="t-boot"><div><span class="kit-eyebrow">{server().kind} · {server().place}</span><h1>{server().label}</h1><p>{server().cores} cores, {server().memory} GB, {plans.find(item => item.value === plan())!.label} plan</p></div>
      <Loader label={done() === 100 ? "Done" : "Deploying"} note={done() === 100 ? "everything is running" : steps[Math.min(3, Math.floor(done()! / 25))]} value={done()}/><KitButton onClick={stop}><BackIcon/>{done() === 100 ? "Back" : "Cancel"}</KitButton></main>}>
    <main class="t-console"><Tabs value={part()} onValueChange={setPart}>
      <header><strong class="t-brand">Orbit</strong><TabsList data-look="line" aria-label="Console"><TabsTrigger value="servers">Servers</TabsTrigger><TabsTrigger value="plan">Plan</TabsTrigger><TabsTrigger value="settings">Settings</TabsTrigger></TabsList><KitButton><BackIcon/>Home</KitButton></header>
      <div class="t-console-body"><section>
        <TabsPanel value="servers"><Segments look="track" label="Kind of server" value={kind()} onChange={setKind} options={kinds}/>
          <ScrollArea label="Servers"><Tiles label="Server" value={at()} onChange={setAt} options={shown().map(item => ({ value: item.value, eyebrow: item.kind, label: item.label, hint: `${item.cores} cores · ${item.place}`, media: <Sparkline values={item.values}/> }))}/></ScrollArea></TabsPanel>
        <TabsPanel value="plan"><Tiles label="Plan" value={plan()} onChange={setPlan} options={plans}/></TabsPanel>
        <TabsPanel value="settings"><div class="t-stack"><Switch checked={backup()} onChange={setBackup} hint="At three in the morning, local time.">Back up every night</Switch><Checkbox checked hint="Only when a server does not answer.">Tell me by e-mail</Checkbox><Slider label="Days to keep a backup" min={1} max={60} value={keep()} onInput={setKeep}/></div></TabsPanel>
      </section><section class="t-console-look"><LineChart label={`Load of ${server().label}`} points={server().values.map((value, i) => ({ time: from + i * day, value }))} format={value => Math.round(value) + " %"} height={250}/>
        <span class="kit-eyebrow">{server().kind} · {server().place}</span><h1>{server().label}</h1>
        <Choose><Match when={part() !== "plan"}><div class="t-figures"><Stat label="Cores" value={String(server().cores)}/><Stat label="Memory" value={String(server().memory)} unit="GB"/><Stat label="Cost" value={"€" + server().cost}/><Stat label="Up for" value={String(server().days)} unit="days"/></div></Match>
          <Match when={part() === "plan"}><div class="t-meters"><For each={[["Processor", server().load, "%", 100], ["Memory", Math.round(server().memory * .7), "GB", server().memory], ["Disk", 118, "GB", 240], ["Traffic", 1.9, "TB", 5]] as const}>{([label, value, unit, most], i) => <div><Stat label={label} value={String(value)} unit={unit}/><Progress label={label} value={value / most * 100} style={i() % 3 === 2 ? { "--kit-progress-fill": "var(--kit-eyebrow-ink)" } : undefined}/></div>}</For></div></Match></Choose></section></div>
    </Tabs>
    <footer><Stat label="Server" value={server().label}/><Stat label="Plan" value={plans.find(item => item.value === plan())!.label}/><KitButton look="solid" onClick={start}>Deploy</KitButton></footer></main>
  </Show>;
}
