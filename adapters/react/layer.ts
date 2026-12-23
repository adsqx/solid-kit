// Panels over the page. They live in the browser's top layer (popover="manual"), so no scrolling box, mask or z-index can
// cut them, and they stay where they are in the document: theme variables, focus order and events need no portal.
type Layer = { inside: (node: Node) => boolean; close: (why: "escape" | "outside") => void; /** A modal window: the browser guards it. */ native?: HTMLElement | undefined };
const layers: Layer[] = [];
const listeners = new Set<() => void>();
export const modal = () => layers.filter(entry => entry.native).at(-1)?.native;
export function subscribeModal(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
const key = (event: KeyboardEvent) => {
  const top = layers.at(-1);
  if (event.key !== "Escape" || event.isComposing || !top || top.native) return;
  event.preventDefault();  // or a dialog under this panel would close with it
  event.stopPropagation();
  top.close("escape");
};
const press = (event: Event) => {
  for (const layer of layers.slice().reverse()) {
    if (layer.native || layer.inside(event.target as Node)) return;
    layer.close("outside");
  }
};
/** Escape closes the topmost panel, a press outside closes every panel it is outside of. The page is listened to only
 * while something is open. Call it when the panel opens; it ends with the panel's owner. */
export function layer(entry: Layer) {
  if (!layers.length) { document.addEventListener("keydown", key, true); document.addEventListener("pointerdown", press, true); }
  layers.push(entry);
  if (entry.native) listeners.forEach(fn => fn());
  return () => {
    layers.splice(layers.indexOf(entry), 1);
    if (entry.native) listeners.forEach(fn => fn());
    if (!layers.length) { document.removeEventListener("keydown", key, true); document.removeEventListener("pointerdown", press, true); }
  };
}

/** Has the focus left `host` for good? Not when a window opened over it: from there it comes back. */
export function left(host: Element, event: { relatedTarget: EventTarget | null }) {
  const next = event.relatedTarget;
  if (!(next instanceof Element) || host.contains(next)) return false;
  const over = next.closest("dialog[open]");
  return !over || over.contains(host);
}

export type Side = "top" | "bottom" | "left" | "right";
export type Align = "start" | "center" | "end";
export type Placement = { side?: Side | undefined; align?: Align | undefined; gap?: number | undefined };
type Box = { left: number; right: number; top: number; bottom: number; width: number; height: number };
const across = { top: "bottom", bottom: "top", left: "right", right: "left" } as const, edge = 8;

/** Tells when an element moves without a scroll and without a new size: something above it grew, or went away. */
function follow(target: Element, moved: () => void) {
  let watch: IntersectionObserver | undefined;
  const start = () => {
    watch?.disconnect();
    // The box that is watched is the element's own place: whatever moves the element takes a part of it out of the box.
    const at = target.getBoundingClientRect(), page = document.documentElement, cut = (space: number) => -Math.floor(space) + "px";
    let first = true;
    watch = new IntersectionObserver(() => { if (first) first = false; else { moved(); start(); } }, { root: document, threshold: steps,
      rootMargin: [at.top, page.clientWidth - at.right, page.clientHeight - at.bottom, at.left].map(cut).join(" ") });
    watch.observe(target);
  };
  start();
  return () => watch?.disconnect();
}
const steps = /*#__PURE__*/ Array.from({ length: 101 }, (_, index) => index / 100);

/** Puts an open panel next to its anchor: turns to the other side when there is no room, stays inside the window and says
 * how much height is left (--kit-room) and how wide the anchor is (--kit-anchor). */
export function float(panel: HTMLElement, anchor: () => Element | Box | null | undefined, placement: () => Placement) {
  if (panel.showPopover) { panel.popover = "manual"; panel.showPopover(); }
  const rtl = getComputedStyle(panel).direction === "rtl";
  let width = 0, height = 0;
  const put = (name: string, value: string) => { if (panel.style.getPropertyValue(name) !== value) panel.style.setProperty(name, value); };
  const place = () => {
    const target = anchor();
    if (!target) return;
    const at = target instanceof Element ? target.getBoundingClientRect() : target, { side: wanted = "bottom", align = "start", gap = 6 } = placement();
    const wide = document.documentElement.clientWidth, high = window.innerHeight;
    const room = { bottom: high - at.bottom - gap - edge, top: at.top - gap - edge, right: wide - at.right - gap - edge, left: at.left - gap - edge };
    const first = rtl && (wanted === "left" || wanted === "right") ? across[wanted] : wanted, upright = first === "top" || first === "bottom";
    const side = room[first] >= (upright ? height : width) || room[first] >= room[across[first]] ? first : across[first];
    const most = upright ? Math.max(96, room[side]) : high - 2 * edge, tall = Math.min(height, most);
    const from = align === "center" ? "center" : (align === "end") !== (rtl && upright) ? "end" : "start";
    const line = (low: number, high: number, size: number) => from === "start" ? low : from === "end" ? high - size : (low + high - size) / 2;
    const x = side === "right" ? at.right + gap : side === "left" ? at.left - gap - width : line(at.left, at.right, width);
    const y = side === "bottom" ? at.bottom + gap : side === "top" ? at.top - gap - tall : line(at.top, at.bottom, tall);
    put("left", Math.round(Math.max(edge, Math.min(x, wide - width - edge))) + "px");
    put("top", Math.round(Math.max(edge, Math.min(y, high - tall - edge))) + "px");
    put("--kit-room", Math.round(most) + "px");
    put("--kit-anchor", Math.round(at.width) + "px");
    if (panel.dataset["side"] !== side) panel.dataset["side"] = side;
  };
  const measure = () => {
    panel.style.removeProperty("--kit-room");  // its own height, not the one it was cut to
    width = panel.offsetWidth; height = panel.offsetHeight;
    place();
  };
  const target = anchor();
  if (target instanceof Element) put("--kit-anchor", Math.round(target.getBoundingClientRect().width) + "px");
  measure();
  const scroll = (event: Event) => { if (!(event.target instanceof Node) || !panel.contains(event.target)) place(); };
  const size = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
  let stop: (() => void) | undefined;
  size?.observe(panel);
  if (target instanceof Element) { size?.observe(target); if (typeof IntersectionObserver !== "undefined") stop = follow(target, place); }
  window.addEventListener("scroll", scroll, { capture: true, passive: true });
  window.addEventListener("resize", measure);
  return () => { stop?.(); size?.disconnect(); window.removeEventListener("scroll", scroll, true); window.removeEventListener("resize", measure); };
}

let locks = 0, before = ["", ""];
/** The page behind a window does not scroll, and does not jump when its scrollbar goes. */
export function lockScroll() {
  const style = document.documentElement.style;
  if (!locks++) {
    before = [style.overflow, style.scrollbarGutter];
    if (window.innerWidth > document.documentElement.clientWidth) style.scrollbarGutter = "stable";
    style.overflow = "hidden";
  }
  return () => { if (!--locks) [style.overflow, style.scrollbarGutter] = before as [string, string]; };
}
