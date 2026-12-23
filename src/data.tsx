// Blocks that show records: a table, a list of rows and a list of facts. They lay themselves out by
// their own width (container queries), so the same block fits a page, the right column and a phone.
import { Show, createSignal, onCleanup, onMount, splitProps, type JSX } from "solid-js";

type Slot = JSX.Element;
import { part, type Part } from "./presentation";

/** Native table in its own scroller. Cells align right; `data-left` turns one left, `data-tone` colours it.
 * `stack`: on a narrow width each record becomes a small block and shows the cells' `data-label`. */
export function Table(props: Part<HTMLDivElement> & { label: string; head: Slot; children: Slot; stack?: boolean; parts?: {
  table?: JSX.IntrinsicElements["table"]; head?: Part<HTMLTableSectionElement>; body?: Part<HTMLTableSectionElement>;
} }) {
  const [o, attrs] = splitProps(props, ["label", "head", "children", "stack", "parts", "ref"]);
  const [overflowing, setOverflowing] = createSignal(false);
  let frame!: HTMLDivElement;
  onMount(() => {
    if (typeof ResizeObserver === "undefined" || !globalThis.CSS?.supports("animation-timeline: scroll()")) return;
    // The mask still forms a compositing boundary when its fade is at
    // zero. Attach it only after layout reports actual horizontal overflow;
    // no scroll listener or measurement in the live data-update path.
    const sizes = new ResizeObserver(() => setOverflowing(frame.scrollWidth > frame.clientWidth + 1));
    sizes.observe(frame);
    if (frame.firstElementChild) sizes.observe(frame.firstElementChild);
    onCleanup(() => sizes.disconnect());
  });
  return <div tabIndex={0} role="region" aria-label={o.label} {...part("kit-table", () => attrs)}
    ref={element => { frame = element; if (typeof o.ref === "function") o.ref(element); }}
    data-overflowing={overflowing() || undefined}>
    <table {...o.parts?.table} data-stack={o.stack || undefined}><thead {...o.parts?.head}>{o.head}</thead><tbody {...o.parts?.body}>{o.children}</tbody></table>
  </div>;
}

export function Rows(props: JSX.HTMLAttributes<HTMLUListElement> & { label?: string; children: Slot }) {
  const [o, attrs] = splitProps(props, ["label", "children"]);
  return <ul aria-label={o.label} {...part("kit-rows", () => attrs)}>{o.children}</ul>;
}
/** One record: picture or badge, name with a note, value with a note, actions. */
export function Row(props: Omit<Part<HTMLLIElement>, "title" | "children"> & {
  lead?: Slot; title: Slot; note?: Slot; value?: Slot; detail?: Slot; tone?: string; actions?: Slot; busy?: boolean;
  parts?: { lead?: Part<HTMLSpanElement>; main?: Part<HTMLDivElement>; value?: Part<HTMLDivElement>; actions?: Part<HTMLDivElement> };
}) {
  const [o, attrs] = splitProps(props, ["lead", "title", "note", "value", "detail", "tone", "actions", "busy", "parts"]);
  return <li {...part("kit-row", () => attrs)} data-slim={"value" in props ? undefined : ""} aria-busy={o.busy || attrs["aria-busy"]}>
    <span {...part("kit-row-lead", () => o.parts?.lead)}>{o.lead}</span>
    <div {...part("kit-row-main", () => o.parts?.main)}><strong>{o.title}</strong><Show when={o.note}><small>{o.note}</small></Show></div>
    <div {...part("kit-row-value", () => o.parts?.value)}><strong>{o.value}</strong><Show when={o.detail}><small data-tone={o.tone}>{o.detail}</small></Show></div>
    <Show when={o.actions}><div {...part("kit-row-actions", () => o.parts?.actions)}>{o.actions}</div></Show>
  </li>;
}

export function Facts(props: Part<HTMLDListElement>) {
  return <dl {...part("kit-facts", () => props)} />;
}
export function Fact(props: Omit<Part<HTMLDivElement>, "children"> & { label: Slot; value: Slot; tone?: string; parts?: { term?: Part<HTMLElement>; value?: Part<HTMLElement> } }) {
  const [o, attrs] = splitProps(props, ["label", "value", "tone", "parts"]);
  return <div {...attrs}><dt {...o.parts?.term}>{o.label}</dt><dd {...o.parts?.value} data-tone={o.tone}>{o.value}</dd></div>;
}
