/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { sortRows } from "../../src/sort";
import { memo, useMemo, useCallback, useLayoutEffect, useState, type RefObject } from "react";
import { Checkbox } from "./choice";
import { Table, type TableProps } from "./data";
import { Each } from "./each";
import { ChevronIcon } from "./icons";
import { Pagination } from "./navigation";
import { cls, css, part, useElement, useCurrent, type Part, type Slot } from "./presentation";
import { Empty, Wait } from "./values";
import "../../src/window.css";

type Key = string | number;
/** Four-row buckets keep high-rate scroll events outside React until the range actually changes. */
export function useWindow(box: RefObject<HTMLElement | null>, count: number, size: number, over = 4, enabled = true) {
  if (!(Number.isFinite(size) && size > 0)) throw new RangeError("Row height must be positive");
  const [[start, high], set] = useState<readonly [number, number]>([0, 600]);
  useLayoutEffect(() => {
    const host = box.current;
    if (!host || !enabled) return;
    let first = -1, height = 0;
    const scroll = () => {
      const row = Math.max(0, Math.floor((Math.floor(host.scrollTop / size) - over) / 4) * 4);
      if (first === row) return;
      first = row;
      set([first, height]);
    };
    const resize = () => {
      const measured = host.clientHeight || 600;
      if (measured !== height) { height = measured; first = -1; }
      scroll();
    };
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(resize);
    observer?.observe(host);
    host.addEventListener("scroll", scroll, { passive: true });
    resize();
    return () => { observer?.disconnect(); host.removeEventListener("scroll", scroll); };
  }, [box, size, over, enabled]);
  const span = (Math.ceil(high / size / 4) + 1) * 4 + 2 * over;
  const first = Math.min(start, Math.max(0, count - Math.ceil(high / size) - over));
  return [first, Math.min(count, first + span)] as const;
}

export function VirtualList<T>({ of, by, size, height, label, fallback, children, style, ref, ...rest }: Omit<Part<HTMLDivElement>, "children"> & {
  of: readonly T[]; by: (item: T) => Key; size: number; height?: string | undefined; label: string; fallback?: Slot; children: (item: T, index: number) => Slot;
}) {
  const [box, connect] = useElement(ref), [from, to] = useWindow(box, of.length, size);
  return <div tabIndex={0} role="region" aria-label={label} {...part("kit-window", rest)} ref={connect} style={height ? css(style, { height }) : style}>
    <ul className="kit-rows" style={css(undefined, { paddingTop: from * size, paddingBottom: (of.length - to) * size, "--kit-row-size": size + "px" })}>
      <Each of={of.slice(from, to)} by={by} offset={from} fallback={fallback}>{children}</Each>
    </ul>
  </div>;
}

export type Column<T> = {
  id: string; head: Slot; cell: (row: T) => Slot;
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
  /** Attributes of a row, read again when it changes. */ rowProps?: ((row: T) => Part<HTMLTableRowElement>) | undefined;
  /** On a narrow width each record becomes a block (not with `height`). */ stack?: boolean | undefined;
  empty?: Slot; loading?: boolean | undefined;
};
function sortedRows<T>(rows: readonly T[], columns: readonly Column<T>[], sort?: Sort) {
  const value = sort && columns.find(col => col.id === sort.id)?.sort;
  return value ? sortRows(rows, value, sort.down) : rows;
}
const left = <T,>(column: Column<T>, i: number) => (column.align ?? (i ? "end" : "start")) === "start" ? "" : undefined;
type RecordProps<T> = Pick<DataTableProps<T>, "rowProps" | "selectLabel" | "columns" | "stack"> & {
  row: T; rowKey: Key; index: number | undefined; checked: boolean | undefined; choose: (list: readonly Key[], on: boolean) => void;
};
function RecordRow<T>({ row, rowKey, index, checked, choose, rowProps, selectLabel, columns, stack }: RecordProps<T>) {
  return <tr {...rowProps?.(row)} aria-rowindex={index} aria-selected={checked}>
    {checked !== undefined && <td className="kit-data-pick"><Checkbox aria-label={selectLabel?.(row) ?? "Row " + rowKey} checked={checked} onChange={on => choose([rowKey], on)}/></td>}
    {columns.map((col, i) => <td key={col.id} data-left={left(col, i)} data-label={stack ? col.label ?? (typeof col.head === "string" ? col.head : undefined) : undefined}>{col.cell(row)}</td>)}
  </tr>;
}
const StableRow = /* @__PURE__ */ memo(RecordRow) as typeof RecordRow;
export function DataTable<T>({ rows, by, columns, hidden, sort, onSortChange, selected, onSelectedChange, selectLabel, allLabel = "All rows",
  height, rowHeight = 44, pageSize, rowProps, stack, empty, loading, parts, ref, style, className, ...rest }: DataTableProps<T>) {
  const [local, setLocal] = useState(sort), [page, setPage] = useState(1), [box, connect] = useElement(ref);
  const current = onSortChange ? sort : local;
  const visible = useMemo(() => hidden?.length ? columns.filter(col => !hidden.includes(col.id)) : columns, [columns, hidden]);
  const sorted = useMemo(() => sortedRows(rows, columns, current), [rows, columns, current]);
  const pages = !height && pageSize ? Math.max(1, Math.ceil(rows.length / pageSize)) : 1, at = Math.min(page, pages);
  const window = useWindow(box, sorted.length, rowHeight, 4, !!height);
  const range = height ? window : pageSize ? [(at - 1) * pageSize, at * pageSize] as const : undefined;
  const shown = range ? sorted.slice(...range) : sorted;
  function turn(id: string) {
    const next = current?.id !== id ? { id } : current.down ? undefined : { id, down: true };
    if (onSortChange) onSortChange(next);
    else setLocal(next);
  }
  const selecting = !!selected;
  const keys = useMemo(() => selecting ? rows.map(by) : [], [selecting, rows, by]);
  const [all, some] = useMemo(() => {
    const isOn = (key: Key) => !!selected?.has(key);
    return [keys.length > 0 && keys.every(isOn), keys.some(isOn)];
  }, [keys, selected]);
  const selection = useCurrent({ selected, onSelectedChange });
  const choose = useCallback((list: readonly Key[], on: boolean) => {
    const next = new Set(selection.current.selected);
    for (const key of list) { if (on) next.add(key); else next.delete(key); }
    selection.current.onSelectedChange?.(next);
  }, [selection]);
  const gap = (count: number) => count > 0 && <tr className="kit-table-gap" aria-hidden="true" style={{ height: count * rowHeight }}/>;
  return <><Table {...rest} className={cls("kit-data", className)} stack={stack && !height} ref={connect} data-window={height ? "" : undefined}
    style={height ? css(style, { maxHeight: height, "--kit-row-size": rowHeight + "px" }) : style}
    parts={{ ...parts, table: { "aria-rowcount": range ? rows.length + 1 : undefined, "aria-busy": loading || undefined, ...parts?.table } }}
    head={<tr aria-rowindex={range ? 1 : undefined}>
      {selected && <th className="kit-data-pick"><Checkbox aria-label={allLabel} checked={all} indeterminate={!all && some} onChange={on => choose(keys, on)}/></th>}
      {visible.map((col, i) => <th key={col.id} scope="col" data-left={left(col, i)} aria-label={col.label} style={{ width: col.width }}
        aria-sort={col.sort ? current?.id === col.id ? current.down ? "descending" : "ascending" : "none" : undefined}>
        {col.sort ? <button type="button" className="kit-data-sort" onClick={() => turn(col.id)}>{col.head}<ChevronIcon/></button> : col.head}</th>)}
    </tr>}>
    {height && gap(window[0])}
    {shown.length ? shown.map((row, i) => {
      const key = by(row);
      return <StableRow key={key} rowKey={key} row={row} index={range ? range[0] + i + 2 : undefined}
        checked={selected?.has(key)} {...{ choose, selectLabel, rowProps, stack }} columns={visible}/>;
    }) : <tr><td className="kit-data-empty" colSpan={Math.max(1, visible.length + Number(selecting))}>{loading ? <Wait/> : empty ?? <Empty title="No rows"/>}</td></tr>}
    {height && gap(sorted.length - window[1])}
  </Table>{pages > 1 && <Pagination page={at} pages={pages} onChange={setPage}/>}</>;
}
