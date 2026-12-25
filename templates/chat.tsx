// A talk with an assistant that shows its work.
import { For, createSignal } from "solid-js";
import { Attachment, Badge, Bubble, ChatInput, ChatLog, CodeBlock, ComboIcons, KitButton, NavGroup, NavItem, Prose, Select, Sidebar, Trace, TraceStep } from "./kit";

const talks = ["Rent or buy in Gdańsk", "Holiday budget", "Invoice wording", "Tax return, part 2"];
export default function Chat() {
  const [text, setText] = createSignal(""), [model, setModel] = createSignal("deep"), [menu, setMenu] = createSignal(false), [said, setSaid] = createSignal<string[]>([]);
  return <div class="t-app">
    <Sidebar label="Talks" open={menu()} onClose={() => setMenu(false)} header={<strong class="t-brand">Quay AI</strong>}>
      <KitButton look="solid" class="t-new">New talk</KitButton>
      <NavGroup title="This week"><For each={talks}>{(talk, index) => <NavItem href="#" active={index() === 0}>{talk}</NavItem>}</For></NavGroup>
    </Sidebar>
    <main class="t-talk">
      <header class="t-head"><KitButton class="t-menu" look="icon" aria-label="Menu" onClick={() => setMenu(true)}><ComboIcons.Menu/></KitButton><div><h1 class="t-brand">Rent or buy in Gdańsk</h1></div><Badge tone="up">Saved</Badge></header>
      <ChatLog label="Talk">
        <Bubble from="me" footer={<Attachment name="budget-2026.csv" note="18 KB"/>}>Is it better to rent for five years, or buy a flat for 780,000 zł?</Bubble>
        <Bubble from="plain">
          <Trace open title="Worked it out in four steps" state="done" note="6.4 s">
            <TraceStep title="Read budget-2026.csv" state="done" note="0.2 s"/><TraceStep title="Searched mortgage rates" state="done" note="1.9 s" input="fixed rate, 25 years, December 2026" output="3 offers, 6.1% to 6.8%"/>
            <TraceStep title="Compared the two plans" state="done" note="4.3 s"/>
          </Trace>
          <Prose><h3>Rent, if you may move within six years</h3><p>With 20% down, buying costs about <strong>4,320 zł</strong> a month against 3,400 zł of rent. Buying wins only from the seventh year.</p><ul><li>Rent for five years: 204,000 zł, and your 156,000 zł keeps earning.</li><li>Buy: 259,000 zł, of which 61,000 zł pays off the flat.</li></ul></Prose>
          <CodeBlock title="break-even.ts" text={"const year = plans.findIndex(p => p.buy < p.rent);\n// 6, so from the seventh year"}/>
        </Bubble>
        <For each={said()}>{line => <Bubble from="me">{line}</Bubble>}</For>
      </ChatLog>
      <ChatInput label="Message" placeholder="Ask a question" value={text()} onInput={setText} onSend={() => { setSaid(all => [...all, text()]); setText(""); }}
        tools={<Select label="Thinking" value={model()} onValueChange={setModel} options={[{ value: "deep", label: "Thorough" }, { value: "fast", label: "Quick" }]}/>}/>
    </main>
  </div>;
}
