/** Lets a finger, a mouse, a pen or the arrow keys move an element: it goes through --x and --y, so nothing is laid out again.
 * It stays inside what clips it, or the page. A finger that goes up or down on it scrolls. Returns what ends it. Shared by the three frameworks. */
export function drag(element: HTMLElement): () => void {
  let x = 0, y = 0, from: { x: number; y: number } | undefined, room = [0, 0, 0, 0] as readonly [number, number, number, number];
  /** How far it may go from where it lies now. */
  const look = () => {
    let around = element.parentElement;
    while (around && around !== document.body && getComputedStyle(around).overflow === "visible") around = around.parentElement;
    const box = element.getBoundingClientRect(), root = document.documentElement, clip = around && around !== document.body ? around.getBoundingClientRect() : { left: 0, right: root.clientWidth, top: -scrollY, bottom: root.scrollHeight - scrollY };
    room = [x + Math.min(0, clip.left - box.left), x + Math.max(0, clip.right - box.right), y + Math.min(0, clip.top - box.top), y + Math.max(0, clip.bottom - box.bottom)];
  };
  const go = (toX: number, toY: number) => {
    x = Math.min(room[1], Math.max(room[0], toX)); y = Math.min(room[3], Math.max(room[2], toY));
    element.style.setProperty("--x", x + "px"); element.style.setProperty("--y", y + "px");
  };
  const down = (event: PointerEvent) => { if (event.button) return; look(); from = { x: event.clientX - x, y: event.clientY - y }; element.setPointerCapture(event.pointerId); element.dataset["held"] = ""; };
  const move = (event: PointerEvent) => { if (from) go(event.clientX - from.x, event.clientY - from.y); };
  const up = () => { from = undefined; delete element.dataset["held"]; };
  const key = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 40 : 8, by = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, readonly [number, number]>)[event.key];
    if (!by || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault(); look(); go(x + by[0], y + by[1]);
  };
  const all = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, keydown: key } as Record<string, (event: any) => void>, own = element.hasAttribute("tabindex");
  // An ornament that is hidden from a screen reader must not take the focus either.
  if (!own && element.getAttribute("aria-hidden") !== "true") element.tabIndex = 0;
  for (const name in all) element.addEventListener(name, all[name]!);
  return () => { for (const name in all) element.removeEventListener(name, all[name]!); if (!own) element.removeAttribute("tabindex"); };
}
