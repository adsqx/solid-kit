import { For, createMemo, createSignal, onCleanup, untrack, type Accessor, type Setter } from "#solid";
import type { Slot } from "./presentation";

/** A list whose rows stay: `by` names a row, and the row reads its newest data. <For> over new objects builds every row
 * again at each price, and then a click that began on the old button is lost and the keyboard loses its place.
 * Only the rows whose record is a different object hear of a change; the others do no work at all. */
export type EachProps<T> = { of: readonly T[]; by: (item: T) => string | number; fallback?: Slot; children: (item: () => T, index: Accessor<number>) => Slot };

export function keyed<T>(props: EachProps<T>, restoreFocus: boolean) {
  type Key = string | number;
  const cells = new Map<Key, Setter<T>>();
  let newest = new Map<Key, T>();
  const keys = createMemo<Key[]>((before = []) => {
    const items = new Map<Key, T>();
    for (const item of props.of) items.set(props.by(item), item);
    let same = items.size === before.length, at = 0;
    for (const [key, item] of items) {
      if (before[at++] !== key) same = false;
      if (newest.get(key) !== item) cells.get(key)?.(() => item);
    }
    newest = items;
    if (same) return before;
    // The browser drops the focus of an element that is moved to another place.
    if (restoreFocus && before.length && typeof document !== "undefined") {
      const now = document.activeElement;
      if (now instanceof HTMLElement && now !== document.body) queueMicrotask(() => { if (now.isConnected && document.activeElement === document.body) now.focus({ preventScroll: true }); });
    }
    return [...items.keys()];
  });
  function render(key: Key, index: Accessor<number>) {
    const [value, set] = createSignal<T>(newest.get(key)!);
    cells.set(key, set);
    onCleanup(() => { if (cells.get(key) === set) cells.delete(key); });
    return untrack(() => props.children(value, index));
  }
  return { keys, render };
}

export function Each<T>(props: EachProps<T>) {
  const { keys, render } = keyed(props, true);
  return <For each={keys()} fallback={props.fallback}>{render}</For>;
}
