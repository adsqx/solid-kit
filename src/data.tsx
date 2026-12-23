// Blocks that show records: a table, a list of rows and a list of facts. They lay themselves out by
// their own width (container queries), so the same block fits a page, the right column and a phone.
import { Show, type JSX } from "solid-js";

type Slot = JSX.Element;
type Look = { class?: string; style?: JSX.CSSProperties };

/** Native table in its own scroller. Cells align right; `data-left` turns one left, `data-tone` colours it.
 * `stack`: on a narrow width each record becomes a small block and shows the cells' `data-label`. */
export function Table(props: Look & { label: string; head: Slot; children: Slot; stack?: boolean }) {
  return <div class={"kit-table " + (props.class ?? "")} style={props.style} tabIndex={0} role="region" aria-label={props.label}>
    <table data-stack={props.stack || undefined}><thead>{props.head}</thead><tbody>{props.children}</tbody></table>
  </div>;
}

export function Rows(props: Look & { label?: string; children: Slot }) {
  return <ul class={"kit-rows " + (props.class ?? "")} style={props.style} aria-label={props.label}>{props.children}</ul>;
}
/** One record: picture or badge, name with a note, value with a note, actions. */
export function Row(props: Look & { lead?: Slot; title: Slot; note?: Slot; value?: Slot; detail?: Slot; tone?: string; actions?: Slot; busy?: boolean }) {
  // Without a value there is room for the actions beside the title, also in a narrow list. `in`: reading a slot would build it.
  return <li class={"kit-row " + (props.class ?? "")} style={props.style} aria-busy={props.busy || undefined} data-slim={"value" in props ? undefined : ""}>
    <span class="kit-row-lead">{props.lead}</span>
    <div class="kit-row-main"><strong>{props.title}</strong><Show when={props.note}><small>{props.note}</small></Show></div>
    <div class="kit-row-value"><strong>{props.value}</strong><Show when={props.detail}><small data-tone={props.tone}>{props.detail}</small></Show></div>
    <Show when={props.actions}><div class="kit-row-actions">{props.actions}</div></Show>
  </li>;
}

export function Facts(props: Look & { children: Slot }) {
  return <dl class={"kit-facts " + (props.class ?? "")} style={props.style}>{props.children}</dl>;
}
export function Fact(props: { label: Slot; value: Slot; tone?: string }) {
  return <div><dt>{props.label}</dt><dd data-tone={props.tone}>{props.value}</dd></div>;
}
