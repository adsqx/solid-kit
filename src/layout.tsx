// Lines, frames and moving parts of a page.
import { createSignal, onCleanup, onMount, splitProps, untrack } from "#solid";
import { KitButton } from "./button";
import { BackIcon, NextIcon } from "./icons";
import { give, invoke, part, root, styleWith, type Part, type Slot } from "./presentation";
import "./layout.css";

/** `label`: a word in the middle of the line. */
export function Separator(props: Omit<Part<HTMLDivElement>, "children"> & { vertical?: boolean | undefined; label?: Slot }) {
  const attrs = root(props, ["vertical", "label"], "kit-separator");
  return <div role="separator" aria-orientation={props.vertical ? "vertical" : undefined} {...attrs}>{props.label}</div>;
}
/** Buttons and fields joined into one. */
export function ButtonGroup(props: Part<HTMLDivElement> & { label?: string | undefined; vertical?: boolean | undefined }) {
  const attrs = root(props, ["label", "vertical"], "kit-group");
  return <div role="group" aria-label={props.label} {...attrs} data-vertical={props.vertical || undefined}/>;
}
/** Keeps its shape while a picture or a chart loads: ratio={16 / 9}. */
export function AspectRatio(props: Part<HTMLDivElement> & { ratio: number }) {
  const attrs = root(props, ["ratio", "style"], "kit-ratio");
  return <div {...attrs} style={styleWith(props.style, "aspect-ratio", String(props.ratio))}/>;
}
/** A box that scrolls, with a thin bar and the keyboard. */
export function ScrollArea(props: Part<HTMLDivElement> & { label: string }) {
  const attrs = root(props, ["label"], "kit-scroll");
  return <div tabindex={0} role="region" aria-label={props.label} {...attrs}/>;
}
/** Text written by a person or a model: headings, lists, quotes and code get the look of the kit. */
export function Prose(props: Part<HTMLDivElement>) {
  const attrs = root(props, [], "kit-prose");
  return <div {...attrs}/>;
}

/** Two parts with a border that can be moved with a pointer or the arrows. Put one in another for more.
 * The size is a CSS variable (--at), so nothing inside is built again while it moves. */
export function Split(props: Omit<Part<HTMLDivElement>, "children" | "onChange"> & {
  first: Slot; second: Slot; label: string; vertical?: boolean | undefined; /** Percent of the first part. */ value?: number | undefined; min?: number | undefined; max?: number | undefined; onChange?: ((value: number) => void) | undefined;
}) {
  const attrs = root(props, ["first", "second", "label", "vertical", "value", "min", "max", "onChange", "style", "ref"], "kit-split");
  const [moved, move] = createSignal(untrack(() => props.value ?? 50)), at = () => props.value !== undefined && props.onChange ? props.value : moved();
  let host!: HTMLDivElement;
  const set = (value: number) => { const next = Math.round(Math.min(props.max ?? 90, Math.max(props.min ?? 10, value)) * 10) / 10; if (next !== at()) { move(next); props.onChange?.(next); } };
  const rtl = () => !props.vertical && getComputedStyle(host).direction === "rtl";
  const drag = (event: PointerEvent & { currentTarget: HTMLElement }) => {
    if (event.type === "pointerdown") { event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId); return; }
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = host.getBoundingClientRect(), part = props.vertical ? (event.clientY - box.top) / box.height : (event.clientX - box.left) / box.width;
    set((rtl() ? 1 - part : part) * 100);
  };
  return <div {...attrs} ref={element => { host = element; give(props.ref, element); }} data-vertical={props.vertical || undefined} style={styleWith(props.style, "--at", at() + "%")}>
    <div>{props.first}</div>
    <div role="separator" tabindex="0" class="kit-split-bar" aria-label={props.label} aria-orientation={props.vertical ? "horizontal" : "vertical"} aria-valuenow={Math.round(at())} aria-valuemin={props.min ?? 10} aria-valuemax={props.max ?? 90}
      onPointerDown={drag} onPointerMove={drag} onKeyDown={event => {
        const by = { ArrowLeft: rtl() ? 5 : -5, ArrowRight: rtl() ? -5 : 5, ArrowUp: -5, ArrowDown: 5, Home: -100, End: 100 }[event.key];
        if (by) { event.preventDefault(); set(at() + by); }
      }}/>
    <div>{props.second}</div></div>;
}

/** Slides on native scrolling: a finger, a wheel, the arrows and the two buttons all move the same strip. */
export function Carousel(props: Omit<Part<HTMLDivElement>, "onChange"> & { label: string; backLabel?: string | undefined; nextLabel?: string | undefined; /** What a reader says of a slide: "2 / 5" unless you say it better. */ slideLabel?: ((index: number, count: number) => string) | undefined; onChange?: ((index: number) => void) | undefined; parts?: { track?: Part<HTMLDivElement> | undefined } | undefined }) {
  const attrs = root(props, ["label", "backLabel", "nextLabel", "slideLabel", "onChange", "children", "parts"], "kit-carousel"), [strip, more] = splitProps(part("kit-carousel-track", props, "track"), ["ref", "onScroll"]);
  let track!: HTMLDivElement, at = 0;
  const [ends, setEnds] = createSignal([true, false], { equals: (a, b) => a[0] === b[0] && a[1] === b[1] });
  const look = () => {
    const box = track.getBoundingClientRect(), slides = Array.from(track.children), rtl = getComputedStyle(track).direction === "rtl";
    const away = slides.map(slide => { const rect = slide.getBoundingClientRect(); return Math.abs(rtl ? box.right - rect.right : rect.left - box.left); });
    const now = Math.max(0, away.indexOf(Math.min(...away))), left = Math.abs(track.scrollLeft);
    setEnds([left < 2, left > track.scrollWidth - track.clientWidth - 2]);
    if (now !== at) { at = now; props.onChange?.(now); }
  };
  const go = (step: number) => track.children[Math.max(0, Math.min(track.children.length - 1, at + step))]?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "nearest", inline: "start" });
  // Slides come and go, and a hidden tab has no width until it is shown.
  onMount(() => {
    const name = () => {
      Array.from(track.children).forEach((slide, index, all) => {
        if (slide.hasAttribute("role") && !slide.hasAttribute("data-kit-slide")) return;  // the page has said what it is
        slide.setAttribute("data-kit-slide", ""); slide.setAttribute("role", "group"); slide.setAttribute("aria-roledescription", "slide");
        slide.setAttribute("aria-label", props.slideLabel?.(index, all.length) ?? `${index + 1} / ${all.length}`);
      });
      look();
    };
    const size = new ResizeObserver(look), slides = new MutationObserver(name);
    name(); size.observe(track); slides.observe(track, { childList: true });
    onCleanup(() => { size.disconnect(); slides.disconnect(); });
  });
  return <div role="region" aria-roledescription="carousel" aria-label={props.label} {...attrs}>
    <div tabindex={0} role="group" aria-label={props.label} {...more} ref={element => { track = element; give(strip.ref, element); }} onScroll={event => { invoke(strip.onScroll, event); look(); }}>{props.children}</div>
    <KitButton look="icon" class="kit-carousel-back" aria-label={props.backLabel ?? "Previous"} disabled={ends()[0]} onClick={() => go(-1)}><BackIcon/></KitButton>
    <KitButton look="icon" class="kit-carousel-next" aria-label={props.nextLabel ?? "Next"} disabled={ends()[1]} onClick={() => go(1)}><NextIcon/></KitButton></div>;
}
