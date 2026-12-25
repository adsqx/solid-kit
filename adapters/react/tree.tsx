/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { memo, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { ChevronIcon } from "./icons";
import { css, part, useElement, type Part, type Slot } from "./presentation";
import { treeChoice, treeKey, treeRows, typeAhead, type TreeItem, type TreeRow } from "../../src/tree-model";
import { useWindow } from "./view";
import "../../src/list.css";
import "../../src/tree.css";

export type { TreeItem } from "../../src/tree-model";
export type TreeProps<T extends TreeItem = TreeItem, S extends string | readonly string[] | undefined = string | undefined> = Omit<Part<HTMLDivElement>, "children" | "onSelect"> & {
  label: string; items: readonly T[];
  /** A list of ids allows several at once. Leave it out and the tree keeps its own single choice. */
  selected?: S; onSelectedChange?: ((selected: S extends readonly string[] ? string[] : string) => void) | undefined;
  /** Ids of the open branches. */ expanded?: readonly string[] | undefined; onExpandedChange?: ((ids: string[]) => void) | undefined; defaultExpanded?: readonly string[] | undefined;
  /** Enter or a double click. */ onActivate?: ((item: T) => void) | undefined;
  /** Draws a row instead of its label. Buttons in it do not choose the row. Keep it stable to skip unchanged rows. */ renderItem?: ((item: T) => Slot) | undefined;
  /** Height of the box: then only the rows in view are in the page, `rowHeight` pixels each. */ height?: string | undefined; rowHeight?: number | undefined; empty?: Slot;
};

type RowHandlers = { click: (event: MouseEvent<HTMLDivElement>, id: string) => void; double: (event: MouseEvent, id: string) => void; focus: (event: FocusEvent, id: string) => void };
type RowProps = { row: TreeRow; selected: boolean; stop: boolean; render: ((item: never) => Slot) | undefined; handlers: RowHandlers };
/** A row is drawn again only when what it shows changes. */
const Row = /* @__PURE__ */ memo(function Row({ row, selected, stop, render, handlers }: RowProps) {
  const { item, level, position, size, open } = row;
  return <div role="treeitem" data-id={item.id} className="kit-choice-item kit-tree-row" aria-level={level} aria-posinset={position} aria-setsize={size}
    aria-expanded={open} aria-selected={selected} aria-disabled={item.disabled || undefined} tabIndex={stop ? 0 : -1} style={css(undefined, { "--kit-level": level })}
    onClick={event => handlers.click(event, item.id)} onDoubleClick={event => handlers.double(event, item.id)} onFocus={event => handlers.focus(event, item.id)}>
    <i className="kit-tree-twist" aria-hidden="true">{open !== undefined && <ChevronIcon/>}</i>
    <span className="kit-tree-label">{render ? render(item as never) : item.label}</span>
  </div>;
}, (before, after) => before.row.item === after.row.item && before.row.open === after.row.open && before.row.level === after.row.level && before.row.position === after.row.position
  && before.row.size === after.row.size && before.selected === after.selected && before.stop === after.stop && before.render === after.render);

export function Tree<T extends TreeItem, S extends string | readonly string[] | undefined = string | undefined>({ label, items, selected, onSelectedChange, expanded, onExpandedChange, defaultExpanded,
  onActivate, renderItem, height, rowHeight = 32, empty, ref, style, onKeyDown, ...rest }: TreeProps<T, S>) {
  const [local, setLocal] = useState<readonly string[]>(defaultExpanded ?? []), [mine, setMine] = useState<string>(), [active, setActive] = useState<string>();
  const open = useMemo(() => new Set(expanded ?? local), [expanded, local]), rows = useMemo(() => treeRows(items, open), [items, open]);
  const many = Array.isArray(selected), now = (selected as string | readonly string[] | undefined) ?? mine;
  const chosen = useMemo(() => new Set<string>(typeof now === "string" ? [now] : now ?? []), [now]);
  const [box, connect] = useElement(ref), range = useWindow(box, rows.length, rowHeight, 4, !!height);
  const shown = height ? rows.slice(...range) : rows;
  // One row is in the order of Tab: the last one used, else the chosen one, else the first.
  const stop = (shown.find(row => row.item.id === active) ?? shown.find(row => chosen.has(row.item.id)) ?? shown[0])?.item.id;
  const anchor = useRef<string>(undefined), typed = useRef({ text: "", at: 0 });
  const tell = onSelectedChange as ((selected: string | string[]) => void) | undefined;
  const expand = (ids: readonly string[], on: boolean) => {
    const next = new Set(open);
    for (const id of ids) on ? next.add(id) : next.delete(id);
    setLocal([...next]); onExpandedChange?.([...next]);
  };
  const choose = (row: TreeRow<T>, how: { toggle?: boolean; range?: boolean }) => {
    if (row.item.disabled) return;
    const next = treeChoice(rows, [...chosen], row.item.id, anchor.current, many ? how : {});
    if (!how.range) anchor.current = row.item.id;
    if (!next) return;
    if (!many) setMine(next[0]);
    tell?.(many ? next : next[0]!);
  };
  const find = (id: string) => box.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
  const seek = (id: string, frames: number) => requestAnimationFrame(() => { const node = find(id); if (node) node.focus({ preventScroll: true }); else if (frames) seek(id, frames - 1); });
  const go = (index: number) => {
    const row = rows[index], host = box.current;
    if (!row || !host) return;
    flushSync(() => setActive(row.item.id));
    const node = find(row.item.id);
    if (node) { node.focus(); return; }
    // Out of the window: scroll there and wait for the row.
    host.scrollTop = index * rowHeight - host.clientHeight / 2;
    seek(row.item.id, 10);
  };
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const row = event.target as HTMLElement;
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || row.getAttribute("role") !== "treeitem") return;
    const at = rows.findIndex(other => other.item.id === row.dataset["id"]), command = event.ctrlKey || event.metaKey;
    if (command && event.key.toLowerCase() === "a" && many) { event.preventDefault(); tell?.(rows.filter(other => !other.item.disabled).map(other => other.item.id)); return; }
    if (command) return;
    const move = treeKey(rows, at, event.key, getComputedStyle(box.current!).direction === "rtl");
    if (move) {
      event.preventDefault();
      if (move.open) expand(move.open, true);
      if (move.close !== undefined) expand([move.close], false);
      if (move.choose) choose(rows[at]!, { toggle: event.key === " ", range: event.shiftKey });
      if (move.activate) onActivate?.(rows[at]!.item);
      if (move.to !== undefined) {
        anchor.current ??= rows[at]!.item.id;
        go(move.to);
        if (event.shiftKey && many) choose(rows[move.to]!, { range: true });
      }
    } else if (event.key.length === 1) {
      const last = typed.current;
      last.text = event.timeStamp - last.at > 600 ? event.key : last.text + event.key; last.at = event.timeStamp;
      const found = typeAhead(rows, at, last.text);
      if (found !== undefined) { event.preventDefault(); go(found); }
    }
  };
  // The rows keep one set of handlers, which reads the newest props.
  const latest = useRef({ rows, expand, choose, onActivate });
  latest.current = { rows, expand, choose, onActivate };
  const [handlers] = useState<RowHandlers>(() => {
    const at = (id: string) => latest.current.rows.find(row => row.item.id === id)!;
    return {
      click(event, id) {
        const target = event.target as Element, row = at(id);
        if (target.closest("button,a,input,select,textarea,label")) return;
        if (target.closest(".kit-tree-twist") && row.open !== undefined) { latest.current.expand([id], !row.open); return; }
        setActive(id); event.currentTarget.focus({ preventScroll: true });
        latest.current.choose(row, { toggle: event.ctrlKey || event.metaKey, range: event.shiftKey });
      },
      double(event, id) {
        const row = at(id);
        if ((event.target as Element).closest("button,a,input,select,textarea,.kit-tree-twist")) return;
        if (row.open !== undefined) latest.current.expand([id], !row.open);
        latest.current.onActivate?.(row.item);
      },
      focus(_, id) { setActive(id); },
    };
  });
  return <div {...part("kit-tree", rest)} ref={connect} role="tree" aria-label={label} aria-multiselectable={many || undefined} data-window={height ? "" : undefined}
    style={height ? css(style, { height, "--kit-row-size": rowHeight + "px" }) : style} onKeyDown={event => { onKeyDown?.(event); keys(event); }}>
    <div role="none" style={height ? { paddingTop: range[0] * rowHeight, paddingBottom: (rows.length - range[1]) * rowHeight } : undefined}>
      {shown.length ? shown.map(row => <Row key={row.item.id} row={row} selected={chosen.has(row.item.id)} stop={stop === row.item.id} render={renderItem as ((item: never) => Slot) | undefined} handlers={handlers}/>)
        : <div className="kit-tree-empty" role="none">{empty ?? "Nothing here"}</div>}
    </div></div>;
}
