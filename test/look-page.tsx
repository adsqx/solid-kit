import { render } from "solid-js/web";
import { For } from "solid-js";
import "../src/tokens.css";
import * as k from "../src/index";
import { catalog, windows } from "./catalog";
const s = (n: string) => <span>{n}</span>, own: any = { class: "own", style: {}, "data-own": "y" };
const extra = () => <div>
  <For each={["soft","solid","quiet","icon","chip","tile","text"] as any[]}>{look => <For each={[undefined,"up","down"] as any[]}>{tone => <><k.KitButton look={look} tone={tone}>x</k.KitButton><k.KitButton look={look} tone={tone} aria-pressed="true">x</k.KitButton></>}</For>}</For>
  <For each={["raised","ghost","glass","accent"] as any[]}>{tone => <k.Card tone={tone} title="t" eyebrow="e">x</k.Card>}</For>
  <For each={["up","down","accent",undefined] as any[]}>{tone => <><k.Badge tone={tone}>b</k.Badge><k.Message tone={tone}>m</k.Message><k.Stat size="l" tone={tone} label="l" value="1"/><k.Stat size="s" label="l" value="1"/></>}</For>
  <k.Segments look="track" label="t" value="a" onChange={() => {}} options={[{value:"a",label:"A"},{value:"b",label:"B"}]}/>
  <k.Checkbox checked>c</k.Checkbox><k.Switch checked>c</k.Switch>
  <k.Prose innerHTML="<h1>a</h1><h2>b</h2><p>c <code>d</code></p>"/>
  <k.ButtonGroup label="g"><k.KitButton>a</k.KitButton><k.KitButton>b</k.KitButton></k.ButtonGroup>
  <k.NavItem href="#" aria-current="page" icon={<i/>}>n</k.NavItem>
  <k.Notifications label="News" items={[{id:"1",title:"a",unread:true} as any]} empty="None"/>
</div>;
render(() => <><For each={Object.entries(catalog)}>{([n, m]) => <section data-n={n}>{m(own, s)}</section>}</For>{extra()}<For each={Object.entries(windows)}>{([n, m]) => <section data-n={n}>{m(own, s)}</section>}</For></>, document.getElementById("app")!);
(window as any).dump = () => [...document.querySelectorAll("body *")].flatMap(e => [null, "::before", "::after"].map(p => { const c = getComputedStyle(e, p); if (p && c.content === "none") return null; const o: any = { "@": e.tagName + "." + e.getAttribute("class") + (p ?? "") }; for (const n of c) if (!n.startsWith("--")) o[n] = c.getPropertyValue(n); return o; }).filter(Boolean));
