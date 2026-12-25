import { For, createSignal } from "solid-js";
import { render } from "solid-js/web";
import "../src/tokens.css";
import * as k from "../src/index";

const sheets = import.meta.glob("../src/skins/*.css", { eager: true }), names = Object.keys(sheets).map(path => path.split("/").at(-1)!.slice(0, -4));
const [movable, setMovable] = createSignal(true);
const Few = () => <><k.Card tone="accent" eyebrow="e" title="t" actions={<k.Badge tone="up">b</k.Badge>}><k.KitButton look="solid">s</k.KitButton><k.KitButton>b</k.KitButton><k.TextField label="f"/><k.Checkbox checked>c</k.Checkbox>
  <k.Segments label="s" value="a" onChange={() => {}} options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]}/><k.Message>m</k.Message><k.Progress label="p" value={40}/><k.Stat label="l" value="1"/></k.Card>
  <k.Sticker>s</k.Sticker><k.Marker>m</k.Marker><k.Avatar name="A"/><k.NavItem href="#" active>n</k.NavItem></>;
render(() => <div style={{ width: "340px" }}>
  <For each={names}>{name => <section data-skin={name} data-alone={name}><Few/></section>}</For>
  <For each={names}>{outer => <section data-skin={outer}><For each={names}>{name => <section data-skin={name} data-in={outer + "/" + name}><Few/></section>}</For></section>}</For>
  <div data-testid="stage" style={{ position: "relative", height: "300px" }}><k.Sticker data-testid="free" movable={movable()} turn={12} style="font-size:20px" ref={(element: HTMLElement) => element.dataset["mine"] = "yes"}>Move me</k.Sticker><k.Sticker data-testid="fixed">Stay</k.Sticker></div>
  <k.Stamp text="A · B · " center="C" turn={5} data-testid="stamp"/><k.Marquee label="Rates" data-testid="strip"><a href="#one">One</a><span>Two</span></k.Marquee>
  <k.Fan data-testid="fan"><For each={[1, 2, 3]}>{n => <button type="button" style={{ height: "80px" }}>{n}</button>}</For></k.Fan>
  <div style={{ display: "grid", "grid-template-columns": "1fr 1fr" }}><k.TextField data-testid="plain" label="A"/><k.TextField data-testid="wrong" label="B" error="No"/></div>
</div>, document.getElementById("app")!);
Object.assign(window, {
  names, setMovable,
  /** Everything a skin decides, for each element of a section. A skin that brings no font takes the page's, so fonts are not asked. */
  look: (selector: string) => [...document.querySelectorAll(selector + " *")].flatMap(element => [null, "::before", "::after"].map(pseudo => {
    const style = getComputedStyle(element, pseudo);
    return ["color", "backgroundColor", "backgroundImage", "borderTopWidth", "borderTopColor", "borderTopLeftRadius", "cornerTopLeftShape", "boxShadow", "maskImage", "rotate", "letterSpacing", "fontWeight", "fontSize", "minHeight", "paddingLeft", "opacity"].map(key => key + ":" + style[key as "color"]).join(";");
  })),
});
