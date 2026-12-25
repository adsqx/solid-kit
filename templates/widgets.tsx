// A board of small widgets. Each takes its own data-tint, so one page shows what a skin does with colour.
import { createSignal } from "solid-js";
import { Badge, BarChart, Card, Checkbox, KitButton, Loader, Progress, Segments, Slider, Stat, Switch, Tabs, TabsList, TabsTrigger, TextField, Tiles, Track, type TrackPoint } from "./kit";

const way: TrackPoint[] = [[0, 70], [14, 40], [34, 44], [44, 16], [70, 10], [82, 34], [64, 52], [76, 74], [100, 60]];
export default function Widgets() {
  const [plan, setPlan] = createSignal("team"), [part, setPart] = createSignal("today"), [span, setSpan] = createSignal("w"), [loud, setLoud] = createSignal(64), [on, setOn] = createSignal(true);
  return <main class="t-widgets">
    <header class="t-head"><div style={{ display: "none" }}/><div><span class="kit-eyebrow">Friday / 25 December</span><h1 class="t-title">Overview</h1></div>
      <Tabs value={part()} onValueChange={setPart}><TabsList aria-label="Part"><TabsTrigger value="today">Today</TabsTrigger><TabsTrigger value="week">Week</TabsTrigger><TabsTrigger value="year">Year</TabsTrigger></TabsList></Tabs></header>
    <Card tone="accent" class="t-w-wide" eyebrow="Parcel 4821" title="On the way"><div class="t-w-track"><Track label="Way of the parcel" points={way}/></div>
      <div class="t-w-foot"><Stat label="Arrives" value="14:20"/><Stat label="Stops left" value="3"/><KitButton look="solid">Follow</KitButton></div></Card>
    <Card tone="accent" data-tint="acid" eyebrow="Files" title="Storage"><Stat size="l" label="Used" value="318" unit="GB"/><Progress label="Storage" value={72}/></Card>
    <Card tone="accent" data-tint="violet" eyebrow="Outside" title="Weather"><Stat size="l" label="Rain at 15:40" value="9°"/><div class="t-row"><Badge>Wet</Badge><Badge>Wind 12</Badge></div></Card>
    <Card class="t-w-wide" eyebrow="Choose" title="Your plan"><Tiles label="Plan" value={plan()} onChange={setPlan} options={[{ value: "solo", eyebrow: "One person", label: "Solo", hint: "€9 a month" }, { value: "team", eyebrow: "Up to ten", label: "Team", hint: "€49 a month" }, { value: "firm", eyebrow: "No limit", label: "Firm", hint: "€190 a month" }]}/></Card>
    <Card eyebrow="This week" title="Orders" actions={<Segments label="Period" value={span()} onChange={setSpan} options={[{ value: "w", label: "W" }, { value: "m", label: "M" }]}/>}><BarChart label="Orders by day" height="9rem" bars={[["Mon", 6], ["Tue", 9], ["Wed", 4], ["Thu", 12], ["Fri", 15]].map(([label, value]) => ({ label: label as string, value: value as number }))}/></Card>
    <Card eyebrow="Alerts" title="Settings"><div class="t-stack"><Switch checked={on()} onChange={setOn}>E-mail updates</Switch><Checkbox checked>A summary every Friday</Checkbox><Slider label="Volume" min={0} max={100} value={loud()} onInput={setLoud}/></div></Card>
    <Card tone="accent" data-tint="sun" eyebrow="Office" title="Energy"><Stat size="l" label="Today" value="104" unit="kWh"/><Progress label="Energy" value={81}/></Card>
    <Card tone="accent" data-tint="teal" eyebrow="Invite" title="Two seats left"><TextField label="E-mail" placeholder="you@example.com"/><KitButton look="solid">Send</KitButton></Card>
    <Card class="t-w-wide t-w-load" eyebrow="Import" title="Customers"><Loader label="Loading" note="reading the third file of five" value={64}/></Card>
  </main>;
}
