// Decoration with a hand in it: stickers, stamps, a highlighter, a running strip and a hand of cards. All of it is CSS over
// one or two elements; only a sticker that can be moved brings a few lines of script.
import { createUniqueId, onCleanup, untrack, watch } from "#solid";
import { drag } from "./drag";
import { give, root, styleWith, type Part, type Slot } from "./presentation";
import "./stickers.css";

type Turned = { /** Degrees. */ turn?: number | undefined };
const turned = (props: Turned & { style?: Part<HTMLElement>["style"] }) => props.turn === undefined ? props.style : styleWith(props.style, "--turn", props.turn + "deg");

/** A sticker with a rim. `motion`: stick lands once, float and sway go on. `movable` ones can be dragged about.
 * It says what it says; one that is only an ornament takes aria-hidden. */
export function Sticker(props: Part<HTMLSpanElement> & Turned & { shape?: "label" | "round" | "burst" | "tape" | undefined; tone?: "accent" | "ink" | "paper" | "up" | "down" | undefined; motion?: "stick" | "float" | "sway" | undefined; movable?: boolean | undefined }) {
  let element!: HTMLSpanElement;
  const attrs = root(props, ["shape", "tone", "motion", "movable", "turn", "style", "ref"], "kit-sticker", {
    get "data-shape"() { return props.shape ?? "label"; }, get "data-tone"() { return props.tone ?? "accent"; }, get "data-motion"() { return props.motion; }, get "data-movable"() { return props.movable || undefined; },
    get style() { return turned(props); }, ref: (node: HTMLSpanElement) => { element = node; give(props.ref, node); },
  });
  if (untrack(() => props.movable) !== undefined) watch(() => props.movable, on => { if (on) onCleanup(drag(element)); });
  return <span {...attrs}/>;
}

/** A rubber stamp: words around a ring, a word or a sign in the middle. Read out as one picture. */
export function Stamp(props: Omit<Part<HTMLSpanElement>, "children"> & Turned & { text: string; center?: Slot; tone?: "accent" | "ink" | "up" | "down" | undefined; motion?: "stick" | "spin" | undefined }) {
  const id = createUniqueId(), attrs = root(props, ["text", "center", "tone", "motion", "turn", "style"], "kit-stamp", {
    role: "img", get "aria-label"() { return props["aria-label"] ?? props.text; }, get "data-tone"() { return props.tone ?? "accent"; }, get "data-motion"() { return props.motion; }, get style() { return turned(props); },
  });
  return <span {...attrs}><svg viewBox="0 0 120 120" aria-hidden="true"><path id={id} stroke="none" d="M60 17a43 43 0 1 1-.01 0"/><circle cx="60" cy="60" r="57" stroke-width="2.6"/><circle cx="60" cy="60" r="52.5"/><circle cx="60" cy="60" r="34"/>
    <text class="kit-stamp-ring" textLength="262"><textPath href={"#" + id}>{props.text}</textPath></text><text class="kit-stamp-center" x="60" y="67">{props.center ?? "★"}</text></svg></span>;
}

/** Words under a highlighter. `motion` draws the stroke. */
export function Marker(props: Part<HTMLElement> & { motion?: boolean | undefined }) {
  const attrs = root(props, ["motion"], "kit-marker", { get "data-motion"() { return props.motion || undefined; } });
  return <mark {...attrs}/>;
}

/** A strip that runs round and round; it stops under the pointer and in focus, and stands still for people who want less motion. */
export function Marquee(props: Part<HTMLDivElement> & { label: string }) {
  const attrs = root(props, ["label", "children"], "kit-marquee");
  return <div role="group" tabindex={0} aria-label={props.label} {...attrs}><div>{props.children}</div><div aria-hidden="true" inert>{props.children}</div></div>;
}

/** Up to seven things held like cards; the one that is pointed at comes out. */
export function Fan(props: Part<HTMLDivElement>) {
  const attrs = root(props, [], "kit-fan");
  return <div {...attrs}/>;
}
