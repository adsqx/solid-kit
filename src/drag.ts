/** Lets a finger, a mouse or a pen move an element: it goes with the pointer through --x and --y, so nothing is laid out again.
 * Returns what ends it. Shared by the three frameworks. */
export function drag(element: HTMLElement): () => void {
  let x = 0, y = 0, from: { x: number; y: number } | undefined;
  const down = (event: PointerEvent) => { if (event.button) return; from = { x: event.clientX - x, y: event.clientY - y }; element.setPointerCapture(event.pointerId); element.dataset["held"] = ""; };
  const move = (event: PointerEvent) => { if (!from) return; x = event.clientX - from.x; y = event.clientY - from.y; element.style.setProperty("--x", x + "px"); element.style.setProperty("--y", y + "px"); };
  const up = () => { from = undefined; delete element.dataset["held"]; };
  const all = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up } as Record<string, (event: any) => void>;
  for (const name in all) element.addEventListener(name, all[name]!);
  return () => { for (const name in all) element.removeEventListener(name, all[name]!); };
}
