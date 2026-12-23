/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { memo } from "react";
import type { Slot } from "./presentation";

type Render<T> = (item: T, index: number) => Slot;
function Item<T>({ row, at, render }: { row: T; at: number; render: Render<T> }) {
  return render(row, at);
}
const StableItem = /* @__PURE__ */ memo(Item) as typeof Item;

/** Stable keys preserve row DOM and focus. Reuse unchanged record objects and the render callback to skip work. */
export function Each<T>({ of, by, children, fallback, offset = 0 }: {
  of: readonly T[]; by: (item: T) => string | number; children: Render<T>; fallback?: Slot; offset?: number | undefined;
}) {
  return of.length ? of.map((row, i) => <StableItem key={by(row)} row={row} at={offset + i} render={children}/>) : fallback;
}
