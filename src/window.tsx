// Long lists. Only the rows in view are in the page, so ten thousand live records cost as much as thirty.
import { Show, createEffect, createMemo, createSignal, mergeProps, onCleanup, onMount, splitProps, untrack, type Accessor, type JSX } from "solid-js";
import { Checkbox } from "./choice";
import { Table, type TableProps } from "./data";
import { Each } from "./each";
import { ChevronIcon } from "./icons";
import { Pagination } from "./navigation";
import { cls, give, root, styleWith, type Part, type Slot } from "./presentation";
import { Empty, Wait } from "./values";
import "./window.css";

type Key = string | number;
/** Which rows of equal height are in view of a scrolling box. The answer moves in steps of four rows, not with every pixel. */
export function createWindow(count: Accessor<number>, size: Accessor<number>, over = 4) {
  const [top, setTop] = createSignal(0), [high, setHigh] = createSignal(0);
  const range = createMemo(() => {
    const from = Math.max(0, Math.floor(top() / size()) - over), first = Math.min(from - from % 4, Math.max(0, count() - 1));
    return [first, Math.min(count(), first + (Math.ceil((high() || 600) / size() / 4) + 1) * 4 + 2 * over)] as const;
  }, undefined, { equals: (a, b) => a[0] === b[0] && a[1] === b[1] });
  return {
    range,
    /** Give it the box in onMount. */
    watch(box: HTMLElement) {
      const scroll = () => setTop(Math.max(0, Math.floor(box.scrollTop / size()) * size())), resize = new ResizeObserver(() => setHigh(box.clientHeight));
      box.addEventListener("scroll", scroll, { passive: true });
      resize.observe(box); setHigh(box.clientHeight); scroll();
      onCleanup(() => { box.removeEventListener("scroll", scroll); resize.disconnect(); });
    },
  };
}

/** A long list of rows of one height. Give the box a height: with `height`, or with CSS. */
export function VirtualList<T>(props: Omit<Part<HTMLDivElement>, "children"> & { of: readonly T[]; by: (item: T) => Key; size: number; height?: string | undefined; label: string; fallback?: Slot; children: (item: Accessor<T>, index: Accessor<number>) => Slot }) {
  const [own, rest] = splitProps(props, ["of", "by", "size", "height", "label", "fallback", "children", "ref", "style"]), attrs = root("kit-window", rest), view = createWindow(() => own.of.length, () => own.size);
  let box!: HTMLDivElement;
  onMount(() => view.watch(box));
  return <div tabIndex={0} role="region" aria-label={own.label} {...attrs} ref={element => { box = element; give(own.ref, element); }} style={own.height ? styleWith(own.style, "height", own.height) : own.style}>
    <ul class="kit-rows" style={{ "padding-top": view.range()[0] * own.size + "px", "padding-bottom": (own.of.length - view.range()[1]) * own.size + "px", "--kit-row-size": own.size + "px" }}>
      <Each of={own.of.slice(...view.range())} by={own.by} fallback={own.fallback}>{(item, index) => own.children(item, () => view.range()[0] + index())}</Each></ul></div>;
}

export type Column<T> = {
  id: string; head: Slot; cell: (row: Accessor<T>) => Slot;
  /** Makes the heading a button that sorts by this. Empty values go last. */
  sort?: ((row: T) => string | number | null | undefined) | undefined;
  /** Text starts, numbers end (default: the first column starts, the rest end). */
  align?: "start" | "end" | undefined; width?: string | undefined;
  /** Name of the cell when a record is stacked on a phone, and of a heading that is not text. */ label?: string | undefined;
};
export type Sort = { id: string; down?: boolean | undefined };
export type DataTableProps<T> = Omit<TableProps, "head" | "children" | "stack"> & {
  rows: readonly T[]; by: (row: T) => Key; columns: readonly Column<T>[]; hidden?: readonly string[] | undefined;
  /** The table's own state unless `onSortChange` is given. */ sort?: Sort | undefined; onSortChange?: ((sort: Sort | undefined) => void) | undefined;
  /** Rows chosen with a box in front of them. */ selected?: ReadonlySet<Key> | undefined; onSelectedChange?: ((keys: Set<Key>) => void) | undefined; selectLabel?: ((row: T) => string) | undefined; allLabel?: string | undefined;
  /** Height of the box: only the rows in view are mounted, and the heading stays. */ height?: string | undefined; rowHeight?: number | undefined;
  /** Rows on a page, instead of scrolling. */ pageSize?: number | undefined;
  /** Attributes of a row, read again when it changes. */ rowProps?: ((row: Accessor<T>) => Part<HTMLTableRowElement>) | undefined;
  /** On a narrow width each record becomes a block (not with `height`). */ stack?: boolean | undefined;
  empty?: Slot; loading?: boolean | undefined;
};
const order = /*#__PURE__*/ new Intl.Collator(undefined, { numeric: true });
/** Rows of data with sorting, choosing, pages or a window. Give it new records or records with signals inside: only the
 * cells whose value changed are written, and a row keeps its element, its focus and its place. */
export function DataTable<T>(props: DataTableProps<T>) {
  const [own, rest] = splitProps(props, ["rows", "by", "columns", "hidden", "sort", "onSortChange", "selected", "onSelectedChange", "selectLabel", "allLabel", "height", "rowHeight", "pageSize", "rowProps", "stack", "empty", "loading", "parts", "ref", "style", "class"]);
  const [local, setLocal] = createSignal(untrack(() => own.sort)), sort = () => own.onSortChange ? own.sort : local(), [page, setPage] = createSignal(1);
  const columns = createMemo(() => own.hidden?.length ? own.columns.filter(column => !own.hidden!.includes(column.id)) : own.columns);
  const sorted = createMemo(() => {
    const by = sort(), value = by && own.columns.find(column => column.id === by.id)?.sort;
    if (!value) return own.rows;
    const way = by.down ? -1 : 1, blank = (item: unknown) => item === null || item === undefined || item !== item;
    return own.rows.map((row, at) => ({ row, at, key: value(row) })).sort((a, b) => {
      if (blank(a.key) || blank(b.key)) return Number(blank(a.key)) - Number(blank(b.key)) || a.at - b.at;
      return way * (typeof a.key === "number" && typeof b.key === "number" ? a.key - b.key : order.compare(String(a.key), String(b.key))) || a.at - b.at;
    }).map(item => item.row);
  });
  const pages = () => own.pageSize ? Math.max(1, Math.ceil(own.rows.length / own.pageSize)) : 1, at = () => Math.min(page(), pages());
  const size = () => own.rowHeight ?? 44, view = createWindow(() => sorted().length, size);
  const range = () => own.height ? view.range() : own.pageSize ? [(at() - 1) * own.pageSize, at() * own.pageSize] as const : undefined;
  const shown = createMemo(() => { const now = range(); return now ? sorted().slice(...now) : sorted(); });
  const turn = (column: Column<T>) => { const now = sort(), next = now?.id !== column.id ? { id: column.id } : now.down ? undefined : { id: column.id, down: true }; setLocal(next); own.onSortChange?.(next); };
  const keys = createMemo(() => own.selected ? own.rows.map(own.by) : []), all = () => keys().length > 0 && keys().every(key => own.selected!.has(key));
  const choose = (list: readonly Key[], on: boolean) => { const next = new Set(own.selected); for (const key of list) on ? next.add(key) : next.delete(key); own.onSelectedChange?.(next); };
  const start = (column: Column<T>, index: number) => (column.align ?? (index ? "end" : "start")) === "start" ? "" : undefined;
  const gap = (rows: number) => <Show when={rows > 0}><tr class="kit-table-gap" aria-hidden="true" style={{ height: rows * size() + "px" }}/></Show>;
  let box!: HTMLDivElement;
  createEffect(() => { if (own.height) untrack(() => view.watch(box)); });
  const wide = () => columns().length + (own.selected ? 1 : 0);
  return <><Table {...rest} class={cls("kit-data", own.class)} stack={own.stack && !own.height} ref={element => { box = element; give(own.ref, element); }} data-window={own.height ? "" : undefined}
    style={own.height ? styleWith(styleWith(own.style, "max-height", own.height), "--kit-row-size", size() + "px") : own.style}
    parts={{ ...own.parts, table: { "aria-rowcount": range() ? own.rows.length + 1 : undefined, "aria-busy": own.loading || undefined, ...own.parts?.table } as JSX.IntrinsicElements["table"] }}
    head={<tr aria-rowindex={range() ? 1 : undefined}>
      <Show when={own.selected}><th class="kit-data-pick"><Checkbox aria-label={own.allLabel ?? "All rows"} checked={all()} indeterminate={!all() && keys().some(key => own.selected!.has(key))} onChange={on => choose(keys(), on)}/></th></Show>
      {columns().map((column, index) => <th scope="col" data-left={start(column, index)} aria-label={column.label} style={{ width: column.width }} aria-sort={column.sort ? sort()?.id === column.id ? sort()!.down ? "descending" : "ascending" : "none" : undefined}>
        {column.sort ? <button type="button" class="kit-data-sort" onClick={() => turn(column)}>{column.head}<ChevronIcon/></button> : column.head}</th>)}</tr>}>
    {gap(own.height ? view.range()[0] : 0)}
    <Each of={shown()} by={own.by} fallback={<tr><td class="kit-data-empty" colSpan={wide()}>{own.loading ? <Wait/> : own.empty ?? <Empty title="No rows"/>}</td></tr>}>{(row, index) => {
      const key = untrack(() => own.by(row())), extra = own.rowProps ? mergeProps(() => own.rowProps!(row)) : {};
      return <tr {...extra} aria-rowindex={range() ? range()![0] + index() + 2 : undefined} aria-selected={own.selected ? own.selected.has(key) : undefined}>
        <Show when={own.selected}><td class="kit-data-pick"><Checkbox aria-label={own.selectLabel?.(row()) ?? "Row " + key} checked={own.selected!.has(key)} onChange={on => choose([key], on)}/></td></Show>
        {columns().map((column, at) => <td data-left={start(column, at)} data-label={own.stack ? column.label ?? (typeof column.head === "string" ? column.head : undefined) : undefined}>{column.cell(row)}</td>)}</tr>;
    }}</Each>
    {gap(own.height ? sorted().length - view.range()[1] : 0)}
  </Table><Show when={pages() > 1}><Pagination page={at()} pages={pages()} onChange={setPage}/></Show></>;
}
