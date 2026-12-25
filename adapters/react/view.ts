import { useLayoutEffect, useState, type RefObject } from "react";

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
