import { createMemo, createRenderEffect, mapArray, mergeProps, onMount, splitProps, untrack } from "solid-js";
import { isServer } from "solid-js/web";
import { Table, type TableProps } from "./data";
import { keyed, type EachProps } from "./each";
import { reconcileRows } from "./order";
import { give, part } from "./presentation";

export type RankedTableProps<T> = Omit<TableProps, "children"> & EachProps<T>;

/** Full native table for frequently re-ranked records. Each child and the optional
 * fallback must return a single, stable tr. For fragments use Table with Each. */
export function RankedTable<T>(props: RankedTableProps<T>) {
  const [list, rest] = splitProps(props, ["of", "by", "children", "fallback", "parts"]);
  const { keys, render } = keyed(list, false);
  function row(value: ReturnType<typeof render>) {
    if (!isServer && (!(value instanceof Element) || value.localName !== "tr")) {
      throw new TypeError("RankedTable needs one tr per record and for its fallback");
    }
    return value;
  }
  const map = mapArray(keys, (key, index) => row(render(key, index)),
    "fallback" in list ? { fallback: () => {
      const fallback = list.fallback;
      return fallback == null ? undefined : row(fallback);
    } } : {});
  // mapArray reuses its previous output as scratch space. Snapshot the order
  // before the next change, including the first update after hydration.
  const rows = createMemo(() => {
    const mapped = map();
    return mapped.length === 1 && mapped[0] === undefined ? [] : mapped.slice();
  });
  let body!: HTMLTableSectionElement;
  const attrs = part("", props, "body");
  const parts = mergeProps(() => list.parts ?? {}, {
    body: mergeProps(attrs, { ref(el: HTMLTableSectionElement) { body = el; give(attrs.ref, el); } }),
  });
  // Solid constructs and hydrates the initial markup and owns row lifetimes.
  // After mount only this effect places nodes, so two reconcilers never compete.
  const initial = untrack(rows);
  onMount(() => {
    let before = initial;
    createRenderEffect(() => {
      const after = rows();
      if (before === after) return;
      reconcileRows(body, before as Element[], after as Element[]);
      before = after;
    });
  });
  return <Table {...rest} parts={parts} data-ranked={rest.stack ? undefined : ""}>{initial}</Table>;
}
