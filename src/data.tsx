// Blocks that show records: a table, a list of rows and a list of facts. They lay themselves out by
// their own width (container queries), so the same block fits a page, the right column and a phone.
import { splitProps, type JSX } from "solid-js";
import { part, root, slot, type Part, type Slot } from "./presentation";
import "./data.css";

export type TableProps = Part<HTMLDivElement> & { label: string; head: Slot; children: Slot; stack?: boolean | undefined; parts?: {
  table?: JSX.IntrinsicElements["table"] | undefined; head?: Part<HTMLTableSectionElement> | undefined; body?: Part<HTMLTableSectionElement> | undefined;
} | undefined };
/** Native table in its own scroller. Cells align right; `data-left` turns one left, `data-tone` colours it.
 * `stack`: on a narrow width each record becomes a small block and shows the cells' `data-label`. */
export function Table(props: TableProps) {
  const [own, rest] = splitProps(props, ["label", "head", "children", "stack", "parts"]);
  const attrs = root("kit-table", rest), table = part("", own, "table"), head = part("", own, "head"), body = part("", own, "body");
  return <div tabIndex={0} role="region" aria-label={own.label} {...attrs}>
    <table {...table} data-stack={own.stack || undefined}><thead {...head}>{own.head}</thead><tbody {...body}>{own.children}</tbody></table>
  </div>;
}

export function Rows(props: Part<HTMLUListElement> & { label?: string | undefined; children: Slot }) {
  const [own, rest] = splitProps(props, ["label"]), attrs = root("kit-rows", rest);
  return <ul aria-label={own.label} {...attrs}/>;
}
export type RowProps = Omit<Part<HTMLLIElement>, "title" | "children"> & {
  lead?: Slot; title: Slot; note?: Slot; value?: Slot; detail?: Slot; tone?: string | undefined; actions?: Slot; busy?: boolean | undefined;
  parts?: { lead?: Part<HTMLSpanElement> | undefined; main?: Part<HTMLDivElement> | undefined; value?: Part<HTMLDivElement> | undefined; actions?: Part<HTMLDivElement> | undefined } | undefined;
};
/** One record: picture or badge, name with a note, value with a note, actions. */
export function Row(props: RowProps) {
  const [own, rest] = splitProps(props, ["lead", "title", "note", "value", "detail", "tone", "actions", "busy", "parts"]);
  const attrs = root("kit-row", rest), lead = part("kit-row-lead", own, "lead"), main = part("kit-row-main", own, "main"), value = part("kit-row-value", own, "value");
  const valued = "value" in own || "detail" in own;
  return <li {...attrs} data-slim={valued ? undefined : ""} aria-busy={own.busy || attrs["aria-busy"]}>
    {"lead" in own && <span {...lead}>{own.lead}</span>}
    <div {...main}><strong>{own.title}</strong>{slot(own, "note", note => <small>{note()}</small>)}</div>
    {valued && <div {...value}><strong>{own.value}</strong>{slot(own, "detail", detail => <small data-tone={own.tone}>{detail()}</small>)}</div>}
    {slot(own, "actions", actions => { const attrs = part("kit-row-actions", own, "actions"); return <div {...attrs}>{actions()}</div>; })}
  </li>;
}

export function Facts(props: Part<HTMLDListElement>) {
  const [, rest] = splitProps(props, []), attrs = root("kit-facts", rest);
  return <dl {...attrs}/>;
}
export function Fact(props: Omit<Part<HTMLDivElement>, "children"> & { label: Slot; value: Slot; tone?: string | undefined; parts?: { term?: Part<HTMLElement> | undefined; value?: Part<HTMLElement> | undefined } | undefined }) {
  const [own, attrs] = splitProps(props, ["label", "value", "tone", "parts"]), term = part("", own, "term"), value = part("", own, "value");
  return <div {...attrs}><dt {...term}>{own.label}</dt><dd {...value} data-tone={own.tone}>{own.value}</dd></div>;
}
