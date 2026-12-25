// Which rows of a long list are in view, for VirtualList, DataTable and Tree.
import { createMemo, createSignal, onCleanup, type Accessor } from "solid-js";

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
