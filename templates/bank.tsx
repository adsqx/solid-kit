// A bank with an assistant. Take the file and change it: everything here is the kit and the few lines of templates.css.
import { For, createSignal } from "solid-js";
import { Avatar, Badge, BarChart, Bubble, Card, ChatInput, ChatLog, ComboIcons, KitButton, KitLink, LineChart, Marker, Marquee, NavGroup, NavItem, Progress, Row, Rows, Segments, Sidebar, Stamp, Stat, Sticker, Trace, TraceStep } from "./kit";

const day = 86_400_000, from = Date.UTC(2026, 10, 1);
const points = Array.from({ length: 48 }, (_, i) => ({ time: from + i * day, value: 41_200 + i * 160 + Math.sin(i / 3.1) * 1300 + Math.sin(i / 1.3) * 420 }));
const money = (value: number) => "€" + Math.round(value).toLocaleString("en-US");
const spent = [{ label: "Jul", value: 2140 }, { label: "Aug", value: 2890 }, { label: "Sep", value: 1980 }, { label: "Oct", value: 2310 }, { label: "Nov", value: 1760 }, { label: "Dec", value: 1420 }];
const payments = [
  { who: "Atelier Nord", what: "Invoice 214 · today", sum: "−€1,280.00" }, { who: "Salary", what: "Lumen Studio · yesterday", sum: "+€6,450.00", up: true },
  { who: "City Rail", what: "Travel · Tuesday", sum: "−€48.20" }, { who: "Interest", what: "Savings 4.1% · Monday", sum: "+€92.14", up: true },
];

export default function Bank() {
  const [span, setSpan] = createSignal("6w"), [text, setText] = createSignal(""), [menu, setMenu] = createSignal(false);
  return <div class="t-app">
    <Sidebar label="Places" open={menu()} onClose={() => setMenu(false)} header={<strong class="t-brand">Oak &amp; Quay</strong>}
      footer={<div class="t-me"><Avatar name="Ida Berg"/><span>Ida Berg<small>Private</small></span></div>}>
      <NavGroup title="Money"><NavItem href="#" active icon={<ComboIcons.Home/>}>Overview</NavItem><NavItem href="#" icon={<ComboIcons.Card/>} note="3">Cards</NavItem><NavItem href="#" icon={<ComboIcons.Swap/>}>Transfers</NavItem></NavGroup>
      <NavGroup title="Growth"><NavItem href="#" icon={<ComboIcons.Leaf/>}>Savings</NavItem><NavItem href="#" icon={<ComboIcons.Chart/>}>Investments</NavItem></NavGroup>
    </Sidebar>
    <main class="t-main">
      <header class="t-head"><KitButton class="t-menu" look="icon" aria-label="Menu" onClick={() => setMenu(true)}><ComboIcons.Menu/></KitButton>
        <div><span class="kit-eyebrow">Friday, 25 December</span><h1>Good evening, Ida</h1></div>
        <div class="t-actions"><KitButton>Statement</KitButton><KitButton look="solid">New transfer</KitButton></div></header>
      <div class="t-grid">
        <Card class="t-wide" eyebrow="Net worth" title="Everything, in one line" actions={<Segments label="Period" value={span()} onChange={setSpan} options={[{ value: "1w", label: "1W" }, { value: "6w", label: "6W" }, { value: "1y", label: "1Y" }]}/>}>
          <div class="t-figures"><Stat size="l" label="Total" value="€48,920" detail="after today's invoice"/><Stat label="This month" value="+€3,214" tone="up"/><Stat label="Yield" value="4.1" unit="%"/></div>
          <LineChart label="Net worth" points={points} format={money} height={210}/>
        </Card>
        <Card tone="accent" class="t-plan" eyebrow="Plan" title="A house by the lake" hint="At this pace you are there in March 2028.">
          <Sticker class="t-pin" shape="burst" motion="stick" movable turn={11}>4.1%</Sticker>
          <Stat size="l" label="Saved" value="€31,400" unit="of €60,000"/><Progress label="Saved" value={52}/><div class="t-row"><Badge tone="up">On track</Badge><Badge>Automatic</Badge></div>
          <KitButton look="solid">Add money</KitButton>
        </Card>
        <Card eyebrow="Latest" title="Payments" footer={<KitLink href="#" arrow>All payments</KitLink>}>
          <Rows label="Payments"><For each={payments}>{item => <Row lead={<Avatar name={item.who}/>} title={item.who} note={item.what} value={<span data-tone={item.up ? "up" : undefined}>{item.sum}</span>}/>}</For></Rows>
        </Card>
        <Card eyebrow="Spending" title="December is quiet" hint="A fifth less than in November." footer={<KitLink href="#" arrow>All categories</KitLink>}><BarChart label="Spending by month" bars={spent} format={money} height="14rem"/></Card>
        <Card class="t-chat" eyebrow="Assistant" title="Ask about your money" actions={<Badge tone="accent">Beta</Badge>}>
          <ChatLog label="Talk">
            <Bubble from="me">Can I pay the invoice and still save this month?</Bubble>
            <Bubble from="plain"><Trace title="Looked at three accounts" state="done" note="1.2 s"><TraceStep title="Read balances" state="done" note="0.3 s"/><TraceStep title="Checked the plan" state="done" note="0.9 s"/></Trace>
              <p>Yes. After the invoice you keep <Marker motion>€3,214 this month</Marker>, and the plan needs only €1,100 of it.</p></Bubble>
          </ChatLog>
          <ChatInput label="Message" placeholder="Ask anything" value={text()} onInput={setText} onSend={() => setText("")}/>
        </Card>
      </div>
      <Marquee label="Rates"><For each={["EUR/USD 1.084", "EUR/GBP 0.852", "Savings 4.1%", "Mortgage 3.3%", "Gold €2,410", "EUR/PLN 4.26"]}>{rate => <Badge>{rate}</Badge>}</For></Marquee>
      <footer class="t-foot"><Stamp text="LICENSED BANK · SINCE 1924 · " center="O&Q" motion="spin"/><p>Deposits are protected up to €100,000 per client.</p></footer>
    </main>
  </div>;
}
