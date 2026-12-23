// Every block on one page. The numbers are made up; the marks and the behaviour are real.
import { For } from "solid-js";
import { render } from "solid-js/web";
import { createSolidStore } from "@adsq/solid-signal-store";
import "../src/tokens.css";
import "./demo.css";
import { AlertIcon, Avatar, Badge, Card, CardHeader, Coin, Dialog, DotMeter, DotStrip, Empty, Fact, Facts, Field, FoldCard, KitButton, KitLink, LineChart, Message, Popover, RingDial, Row, Rows, SearchIcon, Segments, Slider, Stat, StatusDot, Table, Toast, Wait } from "../src";

const day = Array.from({ length: 96 }, (_, i) => ({ time: Date.UTC(2026, 0, 5) + i * 900_000, value: 10_000 + Math.sin(i / 9) * 120 + Math.sin(i / 3.1) * 36 + i * 3 }));
const money = (value: number) => value.toLocaleString("en", { maximumFractionDigits: 0 });
const coins = [["BTC", "0.42", "18,240", 2.4], ["ETH", "3.10", "6,020", -1.1], ["SOL", "41", "4,310", 5.8]] as const;

function Demo() {
  const { store: s } = createSolidStore({ theme: new URLSearchParams(location.search).get("theme") === "light" ? "light" : "dark", side: "buy", range: "1d", size: 40, open: false, window: false }, "demo"), d = s.$draft;
  return <div class="demo" data-theme={s.theme()}>
    <header><div><h1>Solid Kit</h1><p>Reusable blocks: slots for content, CSS variables for the look.</p></div>
      <Segments label="Theme" look="track" value={s.theme()} onChange={value => { d.theme = value; }} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]}/></header>
    <div class="demo-grid">
      <Card class="wide" eyebrow="LineChart" title="Balance" actions={<Badge tone="up">+3.1%</Badge>} hint="Crosshair, keyboard arrows and a base line."><LineChart points={day} base={10_000} label="Balance over a day" format={money} compare={(v, base) => (v >= base ? "+" : "−") + money(Math.abs(v - base))}/></Card>
      <Card title="Shares" eyebrow="RingDial"><RingDial label="Shares" shares={[{ label: "Cash", value: 52, color: "var(--ink)" }, { label: "BTC", value: 30, color: "var(--accent)" }, { label: "ETH", value: 18, color: "var(--positive)" }]}><Stat label="Total" value="28,570" size="l"/></RingDial></Card>
      <Card title="Holdings" eyebrow="Rows · Coin"><Rows label="Holdings"><For each={coins}>{([name, units, value, change]) => <Row lead={<Coin symbol={name + "USDT"}/>} title={name} note={units} value={value} detail={(change > 0 ? "+" : "−") + Math.abs(change) + "%"} tone={change > 0 ? "up" : "down"}/>}</For></Rows></Card>
      <Card title="New order" eyebrow="Segments · Field · Slider"><div class="demo-stack">
        <Segments label="Side" look="track" value={s.side()} onChange={value => { d.side = value; }} options={[{ value: "buy", label: "Buy", tone: "up" }, { value: "sell", label: "Sell", tone: "down" }]}/>
        <Field label="Amount" suffix="USDT" hint="Free: 9,420"><input inputmode="decimal" value="500"/></Field>
        <Slider label="Part of cash" min={0} max={100} value={s.size()} text={s.size() + "%"} onInput={value => { d.size = value; }}/>
        <KitButton look="solid" tone={s.side() === "buy" ? "up" : "down"}>{s.side() === "buy" ? "Buy" : "Sell"} BTC</KitButton></div></Card>
      <Card title="Buttons" eyebrow="KitButton · KitLink · Popover · Dialog"><div class="demo-stack">
        <div class="demo-line"><KitButton look="solid">Main</KitButton><KitButton>Soft</KitButton><KitButton look="quiet">Quiet</KitButton><KitButton look="icon" aria-label="Search"><SearchIcon/></KitButton></div>
        <div class="demo-line"><KitButton look="chip">Chip</KitButton><KitButton look="chip" tone="down">Close</KitButton><KitLink href="#" arrow>All markets</KitLink></div>
        <Popover label="Notices" align="start" open={s.open()} onClose={() => { d.open = false; }} trigger={<KitButton aria-expanded={s.open()} onClick={() => { d.open = !s.open(); }}><AlertIcon/> Notices</KitButton>}>
          <CardHeader title="Notices" hint="Closes on Escape and outside press."/><Empty title="Nothing new"/></Popover>
        <KitButton onClick={() => { d.window = true; }}>Open a window</KitButton>
        <Dialog open={s.window()} title="Close BTC?" closeLabel="Close" onClose={() => { d.window = false; }}><Facts><Fact label="Amount" value="0.05 BTC"/><Fact label="Result" value="+2.4%" tone="up"/></Facts></Dialog></div></Card>
      <Card title="News" eyebrow="Toast"><Toast title="Order filled" tone="up" closeLabel="Close" onClose={() => {}} style={{ position: "static" }} actions={<KitButton look="chip">Show</KitButton>}>0.05 BTC at 47,050</Toast></Card>
      <Card class="wide" title="Orders" eyebrow="Table"><Table label="Orders" stack head={<tr><th>Pair</th><th data-left>Type</th><th>Price</th><th>Amount</th><th>Filled</th></tr>}>
        <For each={coins}>{([name, units, value, change]) => <tr><th data-label="Pair">{name} / USDT</th><td data-left data-label="Type">Limit</td><td data-label="Price">{value}</td><td data-label="Amount">{units}</td><td data-label="Filled" data-tone={change > 0 ? "up" : "down"}>{change > 0 ? "100%" : "20%"}</td></tr>}</For></Table></Card>
      <Card title="Signals" eyebrow="DotMeter · DotStrip · Wait"><div class="demo-stack"><DotMeter label="Progress" value={62}/><DotMeter label="Buyers and sellers" split value={57}/><DotMeter label="Price in its range" at value={71}/><DotStrip busy/><Wait label="Reading the market"/></div></Card>
      <Card title="Facts" eyebrow="Facts · Badge"><Facts><Fact label="Status" value={<span class="demo-line"><StatusDot status="online"/>Live</span>}/><Fact label="Spread" value="0.01"/><Fact label="Change" value="+2.4%" tone="up"/></Facts></Card>
      <FoldCard title="Folds" badge={<Badge>3</Badge>} open><Message tone="up">Order filled.</Message></FoldCard>
      <Card tone="accent" title="Author" eyebrow="Avatar · tone accent"><div class="demo-line"><Avatar name="Atlas"/><Stat label="Atlas" value="128" detail="messages" size="s"/></div></Card>
    </div>
  </div>;
}
render(() => <Demo/>, document.getElementById("app")!);
