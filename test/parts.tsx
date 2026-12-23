// Every inner element that a page may dress: its name, and the class that the kit gives it.
import type { JSX } from "solid-js";
import * as k from "../src/index";

type Mine = { class: string; "data-part": string };
/** `mine(name)`: what the page says about one part. `live`: it comes from a signal, not written in place. */
export const parts: Record<string, { made: Record<string, string>; block: (mine: (name: string) => Mine) => JSX.Element }> = {
  Card: { made: { header: "kit-card-head", title: "kit-title", hint: "kit-hint", actions: "kit-actions", footer: "kit-card-foot" }, block: mine => <k.Card level={2} title="Title" hint="Hint" actions="Do" footer="Foot"
    parts={{ header: mine("header"), title: mine("title"), hint: mine("hint"), actions: mine("actions"), footer: mine("footer") }}/> },
  Fold: { made: { summary: "", body: "kit-fold-body" }, block: mine => <k.Fold title="Fold" open parts={{ summary: mine("summary"), body: mine("body") }}>Body</k.Fold> },
  Stat: { made: { label: "kit-stat-label", value: "kit-stat-value", detail: "kit-stat-detail" }, block: mine => <k.Stat label="Label" value="1" detail="more" tone="up" parts={{ label: mine("label"), value: mine("value"), detail: mine("detail") }}/> },
  Row: { made: { lead: "kit-row-lead", main: "kit-row-main", value: "kit-row-value", actions: "kit-row-actions" }, block: mine => <k.Rows><k.Row lead="L" title="Title" note="Note" value="1" detail="2" actions="Do"
    parts={{ lead: mine("lead"), main: mine("main"), value: mine("value"), actions: mine("actions") }}/></k.Rows> },
  Fact: { made: { term: "", value: "" }, block: mine => <k.Facts><k.Fact label="Term" value="Value" tone="up" parts={{ term: mine("term"), value: mine("value") }}/></k.Facts> },
  Table: { made: { table: "", head: "", body: "" }, block: mine => <k.Table label="Table" head={<tr><th>Head</th></tr>} parts={{ table: mine("table"), head: mine("head"), body: mine("body") }}><tr><td>Cell</td></tr></k.Table> },
  TextField: { made: { root: "kit-field framed", label: "kit-field-label", box: "kit-field-box", hint: "kit-field-hint", error: "kit-field-hint" }, block: mine => <k.TextField label="Text" hint="Hint" error="Wrong" rootClass="framed" icon="i" suffix="s"
    parts={{ root: mine("root"), label: mine("label"), box: mine("box"), hint: mine("hint"), error: mine("error") }}/> },
  Field: { made: { label: "kit-field-label", box: "kit-field-box", hint: "kit-field-hint" }, block: mine => <k.Field label="Own" hint="Hint" parts={{ label: mine("label"), box: mine("box"), hint: mine("hint") }}><input/></k.Field> },
  CodeBlock: { made: { code: "" }, block: mine => <k.CodeBlock title="Code" text="one" parts={{ code: mine("code") }}/> },
  RingDial: { made: { svg: "", center: "kit-ring-center" }, block: mine => <k.RingDial label="Ring" shares={[{ label: "a", value: 1, color: "red" }]} parts={{ svg: mine("svg"), center: mine("center") }}>1</k.RingDial> },
  LineChart: { made: { svg: "" }, block: mine => <k.LineChart label="Line" points={[{ time: 1, value: 1 }, { time: 2, value: 2 }]} format={String} parts={{ svg: mine("svg") }}/> },
  Toast: { made: { content: "", close: "kit-button" }, block: mine => <k.Toast title="News" closeLabel="Close" onClose={() => undefined} parts={{ content: mine("content"), close: mine("close") }}/> },
};
export const Dressed = (props: { live: string }) => <>{Object.entries(parts).map(([name, { block }]) => <>
  <section data-dressed={name}>{block(part => ({ class: "mine", "data-part": part }))}</section>
  <section data-dressed={name + " live"}>{block(part => ({ get class() { return props.live; }, "data-part": part }))}</section></>)}</>;

/** Runs in the page: what is wrong with the dressed blocks, in words. A line is `drawn` once its width is known. */
export const undressed = (live: string, drawn = true) => Object.entries(parts).filter(([name]) => drawn || name !== "LineChart").flatMap(([name, { made }]) => [["", "mine"], [" live", live]].flatMap(([kind, mine]) => Object.entries(made).flatMap(([part, builtIn]) => {
  const found = document.querySelectorAll(`[data-dressed="${name}${kind}"] [data-part="${part}"]`), sorted = (words: string) => words.split(" ").filter(Boolean).sort().join(" "), given = sorted(found[0]?.getAttribute("class") ?? ""), wanted = sorted(builtIn + " " + mine);
  return found.length !== 1 ? [`${name}${kind}.${part}: ${found.length} elements`] : given !== wanted ? [`${name}${kind}.${part}: class "${given}", not "${wanted}"`] : [];
})));
