// A tree of things with one or many chosen: layers of a page, files, a table of contents.
import { Show, createMemo, createSignal, flag, splitProps, untrack } from "#solid";
import { Each } from "./each";
import { ChevronIcon } from "./icons";
import { give, invoke, root, styleWith, type Part, type Slot } from "./presentation";
import { treeChoice, treeKey, treeRows, typeAhead, type TreeItem, type TreeRow } from "./tree-model";
import { createWindow } from "./view";
import "./list.css";
import "./tree.css";

export type { TreeItem } from "./tree-model";
export type TreeProps<T extends TreeItem = TreeItem, S extends string | readonly string[] | undefined = string | undefined> = Omit<Part<HTMLDivElement>, "children" | "onSelect"> & {
  label: string; items: readonly T[];
  /** A list of ids allows several at once. Leave it out and the tree keeps its own single choice. */
  selected?: S; onSelectedChange?: ((selected: S extends readonly string[] ? string[] : string) => void) | undefined;
  /** Ids of the open branches. */ expanded?: readonly string[] | undefined; onExpandedChange?: ((ids: string[]) => void) | undefined; defaultExpanded?: readonly string[] | undefined;
  /** Enter or a double click. */ onActivate?: ((item: T) => void) | undefined;
  /** Draws a row instead of its label. Buttons in it do not choose the row. */ renderItem?: ((item: () => T) => Slot) | undefined;
  /** Height of the box: then only the rows in view are in the page, `rowHeight` pixels each. */ height?: string | undefined; rowHeight?: number | undefined; empty?: Slot;
};
export function Tree<T extends TreeItem, S extends string | readonly string[] | undefined = string | undefined>(props: TreeProps<T, S>) {
  const [own] = splitProps(props, ["label", "items", "selected", "onSelectedChange", "expanded", "onExpandedChange", "defaultExpanded", "onActivate", "renderItem", "height", "rowHeight", "empty", "ref", "style", "onKeyDown"]);
  const [local, setLocal] = createSignal<readonly string[]>(untrack(() => own.defaultExpanded ?? [])), [mine, setMine] = createSignal<string>(), [active, setActive] = createSignal<string>();
  const open = createMemo(() => new Set(own.expanded ?? local())), rows = createMemo(() => treeRows(own.items, open()));
  const many = () => Array.isArray(own.selected), chosen = createMemo(() => { const now = own.selected ?? mine(); return new Set<string>(typeof now === "string" ? [now] : now ?? []); });
  const size = () => own.rowHeight ?? 32, view = createWindow(() => rows().length, size);
  const shown = createMemo(() => own.height ? rows().slice(...view.range()) : rows());
  // One row is in the order of Tab: the last one used, else the chosen one, else the first.
  const stop = createMemo(() => { const list = shown(); return (list.find(row => row.item.id === active()) ?? list.find(row => chosen().has(row.item.id)) ?? list[0])?.item.id; });
  let box!: HTMLDivElement, anchor: string | undefined, typed = "", typedAt = 0;
  const expand = (ids: readonly string[], on: boolean) => {
    const next = new Set(open());
    for (const id of ids) on ? next.add(id) : next.delete(id);
    setLocal([...next]); own.onExpandedChange?.([...next]);
  };
  const choose = (row: TreeRow<T>, how: { toggle?: boolean; range?: boolean }) => {
    if (row.item.disabled) return;
    const next = treeChoice(rows(), [...chosen()], row.item.id, anchor, many() ? how : {});
    if (!how.range) anchor = row.item.id;
    if (!next) return;
    if (!many()) setMine(next[0]);
    (own.onSelectedChange as ((selected: string | string[]) => void) | undefined)?.(many() ? next : next[0]!);
  };
  const find = (id: string) => box.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
  const seek = (id: string, frames: number) => requestAnimationFrame(() => { const node = find(id); if (node) node.focus({ preventScroll: true }); else if (frames) seek(id, frames - 1); });
  const go = (index: number) => {
    const row = rows()[index];
    if (!row) return;
    const id = row.item.id;
    setActive(id);
    const node = find(id);
    if (node) { node.focus(); return; }
    // Out of the window: scroll there and wait for the row.
    box.scrollTop = index * size() - box.clientHeight / 2;
    seek(id, 10);
  };
  const keys = (event: KeyboardEvent) => {
    const row = event.target as HTMLElement;
    if (event.defaultPrevented || event.isComposing || event.altKey || row.getAttribute("role") !== "treeitem") return;
    const at = rows().findIndex(other => other.item.id === row.dataset["id"]), command = event.ctrlKey || event.metaKey;
    if (command && event.key.toLowerCase() === "a" && many()) { event.preventDefault(); (own.onSelectedChange as ((ids: string[]) => void) | undefined)?.(rows().filter(other => !other.item.disabled).map(other => other.item.id)); return; }
    if (command) return;
    const move = treeKey(rows(), at, event.key, getComputedStyle(box).direction === "rtl");
    if (move) {
      event.preventDefault();
      if (move.open) expand(move.open, true);
      if (move.close !== undefined) expand([move.close], false);
      if (move.choose) choose(rows()[at]!, { toggle: event.key === " ", range: event.shiftKey });
      if (move.activate) own.onActivate?.(rows()[at]!.item);
      if (move.to !== undefined) {
        anchor ??= rows()[at]!.item.id;
        go(move.to);
        if (event.shiftKey && many()) choose(rows()[move.to]!, { range: true });
      }
    } else if (event.key.length === 1) {
      typed = event.timeStamp - typedAt > 600 ? event.key : typed + event.key; typedAt = event.timeStamp;
      const found = typeAhead(rows(), at, typed);
      if (found !== undefined) { event.preventDefault(); go(found); }
    }
  };
  const attrs = root(props, ["label", "items", "selected", "onSelectedChange", "expanded", "onExpandedChange", "defaultExpanded", "onActivate", "renderItem", "height", "rowHeight", "empty", "ref", "style", "onKeyDown"], "kit-tree");
  return <div {...attrs} role="tree" aria-label={own.label} aria-multiselectable={flag(many() || undefined)}
    data-window={own.height ? "" : undefined} ref={element => { box = element; give(own.ref, element); if (untrack(() => own.height)) queueMicrotask(() => view.watch(box)); }}
    style={own.height ? styleWith(styleWith(own.style, "height", own.height), "--kit-row-size", size() + "px") : own.style}
    onKeyDown={event => { invoke(own.onKeyDown, event); keys(event); }}>
    <div role="none" style={own.height ? { "padding-top": view.range()[0] * size() + "px", "padding-bottom": (rows().length - view.range()[1]) * size() + "px" } : undefined}>
      <Each of={shown()} by={row => row.item.id} fallback={<div class="kit-tree-empty" role="none">{own.empty ?? "Nothing here"}</div>}>{row => {
        const id = untrack(() => row().item.id);
        const click = (event: MouseEvent) => {
          const target = event.target as Element;
          if (target.closest("button,a,input,select,textarea,label")) return;
          if (target.closest(".kit-tree-twist") && row().open !== undefined) { expand([id], !row().open); return; }
          setActive(id); (event.currentTarget as HTMLElement).focus({ preventScroll: true });
          choose(row(), { toggle: event.ctrlKey || event.metaKey, range: event.shiftKey });
        };
        return <div role="treeitem" data-id={id} class="kit-choice-item kit-tree-row" aria-level={row().level} aria-posinset={row().position} aria-setsize={row().size}
          aria-expanded={flag(row().open)} aria-selected={flag(chosen().has(id))} aria-disabled={flag(row().item.disabled || undefined)} tabindex={stop() === id ? 0 : -1} style={{ "--kit-level": row().level }}
          onClick={click} onFocus={() => setActive(id)} onDblClick={event => { if ((event.target as Element).closest("button,a,input,select,textarea,.kit-tree-twist")) return; if (row().open !== undefined) expand([id], !row().open); own.onActivate?.(row().item); }}>
          <i class="kit-tree-twist" aria-hidden="true"><Show when={row().open !== undefined}><ChevronIcon/></Show></i>
          <span class="kit-tree-label">{own.renderItem ? own.renderItem(() => row().item) : row().item.label}</span>
        </div>;
      }}</Each>
    </div></div>;
}
