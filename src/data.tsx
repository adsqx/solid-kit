// Blocks that show records: a table, a list of rows and a list of facts. They lay themselves out by
// their own width (container queries), so the same block fits a page, the right column and a phone.
import { createSignal, flag, onCleanup, onMount, type JSX } from "#solid";
import { dress, give, part, passed, root, slot, type Part, type Slot } from "./presentation";
import "./data.css";

export type TableProps = Part<HTMLDivElement> & { label: string; head: Slot; children: Slot; stack?: boolean | undefined; parts?: {
  table?: JSX.IntrinsicElements["table"] | undefined; head?: Part<HTMLTableSectionElement> | undefined; body?: Part<HTMLTableSectionElement> | undefined;
} | undefined };
/** Native table in its own scroller. Cells align right; `data-left` turns one left, `data-tone` colours it.
 * `stack`: on a narrow width each record becomes a small block and shows the cells' `data-label`. */
export function Table(props: TableProps) {
  let scroller!: HTMLDivElement;
  const [wide, setWide] = createSignal(false), attrs = root(props, ["label", "head", "children", "stack", "parts", "ref"], "kit-table", { get "data-overflowing"() { return wide() || undefined; }, ref: (element: HTMLDivElement) => { scroller = element; give(props.ref, element); } }), table = part("", props, "table"), head = part("", props, "head"), body = part("", props, "body");
  onMount(() => {
    // A mask costs a layer of its own even where it hides nothing: only a table that does not fit gets one.
    const sizes = new ResizeObserver(() => setWide(scroller.scrollWidth > scroller.clientWidth + 1));
    sizes.observe(scroller); sizes.observe(scroller.firstElementChild!);
    onCleanup(() => sizes.disconnect());
  });
  return <div tabindex={0} role="region" aria-label={props.label} {...attrs}>
    <table {...table} data-stack={props.stack || undefined}><thead {...head}>{props.head}</thead><tbody {...body}>{props.children}</tbody></table>
  </div>;
}

export function Rows(props: Part<HTMLUListElement> & { label?: string | undefined; children: Slot }) {
  const attrs = root(props, ["label"], "kit-rows");
  return <ul aria-label={props.label} {...attrs}/>;
}
export type RowProps = Omit<Part<HTMLLIElement>, "title" | "children"> & {
  lead?: Slot; title: Slot; note?: Slot; value?: Slot; detail?: Slot; tone?: string | undefined; actions?: Slot; busy?: boolean | undefined;
  parts?: { lead?: Part<HTMLSpanElement> | undefined; main?: Part<HTMLDivElement> | undefined; value?: Part<HTMLDivElement> | undefined; actions?: Part<HTMLDivElement> | undefined } | undefined;
};
/** One record: picture or badge, name with a note, value with a note, actions. */
export function Row(props: RowProps) {
  const valued = passed(props, "value") || passed(props, "detail");
  const attrs = root(props, ["lead", "title", "note", "value", "detail", "tone", "actions", "busy", "parts"], "kit-row", { "data-slim": valued ? undefined : "", get "aria-busy"() { return flag(props.busy || props["aria-busy"]); } });
  return <li {...attrs}>
    {/*@once*/ passed(props, "lead") && dress(<span class="kit-row-lead">{props.lead}</span>, props, "lead")}
    {/*@once*/ dress(<div class="kit-row-main"><strong>{props.title}</strong>{/*@once*/ slot(props, "note", note => <small>{note()}</small>)}</div>, props, "main")}
    {/*@once*/ valued && dress(<div class="kit-row-value"><strong>{props.value}</strong>{/*@once*/ slot(props, "detail", detail => <small data-tone={props.tone}>{detail()}</small>)}</div>, props, "value")}
    {/*@once*/ slot(props, "actions", actions => dress(<div class="kit-row-actions">{actions()}</div>, props, "actions"))}
  </li>;
}

export function Facts(props: Part<HTMLDListElement>) {
  const attrs = root(props, [], "kit-facts");
  return <dl {...attrs}/>;
}
export function Fact(props: Omit<Part<HTMLDivElement>, "children"> & { label: Slot; value: Slot; tone?: string | undefined; parts?: { term?: Part<HTMLElement> | undefined; value?: Part<HTMLElement> | undefined } | undefined }) {
  const attrs = root(props, ["label", "value", "tone", "parts"], "");
  return <div {...attrs}>{/*@once*/ dress(<dt>{props.label}</dt>, props, "term")}{/*@once*/ dress(<dd data-tone={props.tone}>{props.value}</dd>, props, "value")}</div>;
}
