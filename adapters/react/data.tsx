/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useLayoutEffect, useState } from "react";
import { cls, part, has, useElement, type Part, type Native, type Slot } from "./presentation";
import "../../src/data.css";

export type TableProps = Part<HTMLDivElement> & { label: string; head: Slot; children: Slot; stack?: boolean | undefined; parts?: {
  table?: Native<"table"> | undefined; head?: Part<HTMLTableSectionElement> | undefined; body?: Part<HTMLTableSectionElement> | undefined;
} | undefined };
export function Table({ label, head, children, stack, parts, ref, ...rest }: TableProps) {
  const [box, connect] = useElement(ref), [wide, setWide] = useState(false);
  useLayoutEffect(() => {
    const node = box.current!;
    if (typeof ResizeObserver === "undefined") return;
    const sizes = new ResizeObserver(() => setWide(node.scrollWidth > node.clientWidth + 1));
    sizes.observe(node);
    sizes.observe(node.firstElementChild!);
    return () => sizes.disconnect();
  }, [box]);
  return <div tabIndex={0} role="region" aria-label={label} {...part("kit-table", rest)} data-overflowing={wide || undefined} ref={connect}>
    <table {...parts?.table} data-stack={stack || undefined}><thead {...parts?.head}>{head}</thead><tbody {...parts?.body}>{children}</tbody></table>
  </div>;
}
export function Rows({ label, className, ...rest }: Part<HTMLUListElement> & { label?: string | undefined; children: Slot }) {
  return <ul aria-label={label} {...rest} className={cls("kit-rows", className)}/>;
}
export type RowProps = Omit<Part<HTMLLIElement>, "title" | "children"> & {
  lead?: Slot; title: Slot; note?: Slot; value?: Slot; detail?: Slot; tone?: string | undefined; actions?: Slot; busy?: boolean | undefined;
  parts?: { lead?: Part<HTMLSpanElement> | undefined; main?: Part<HTMLDivElement> | undefined; value?: Part<HTMLDivElement> | undefined; actions?: Part<HTMLDivElement> | undefined } | undefined;
};
export function Row({ lead, title, note, value, detail, tone, actions, busy, parts, className, ...rest }: RowProps) {
  const valued = value !== undefined || detail !== undefined;
  return <li {...rest} className={cls("kit-row", className)} data-slim={valued ? undefined : ""} aria-busy={busy || rest["aria-busy"]}>
    {has(lead) && <span {...part("kit-row-lead", parts?.lead)}>{lead}</span>}
    <div {...part("kit-row-main", parts?.main)}><strong>{title}</strong>{has(note) && <small>{note}</small>}</div>
    {valued && <div {...part("kit-row-value", parts?.value)}><strong>{value}</strong>{has(detail) && <small data-tone={tone}>{detail}</small>}</div>}
    {has(actions) && <div {...part("kit-row-actions", parts?.actions)}>{actions}</div>}
  </li>;
}
export function Facts(props: Part<HTMLDListElement>) { return <dl {...part("kit-facts", props)}/>; }
export function Fact({ label, value, tone, parts, ...rest }: Omit<Part<HTMLDivElement>, "children"> & {
  label: Slot; value: Slot; tone?: string | undefined; parts?: { term?: Part<HTMLElement> | undefined; value?: Part<HTMLElement> | undefined } | undefined;
}) {
  return <div {...rest}><dt {...parts?.term}>{label}</dt><dd data-tone={tone} {...parts?.value}>{value}</dd></div>;
}
