/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useEffect, useId } from "react";
import { drag } from "../../src/drag";
import { cls, css, part, useElement, type Part, type Slot } from "./presentation";
import "../../src/stickers.css";

type Turned = { /** Degrees. */ turn?: number | undefined };
const turned = (turn: number | undefined) => turn === undefined ? {} : { "--turn": turn + "deg" };

/** A sticker with a rim. `motion`: stick lands once, float and sway go on. `movable` ones can be dragged about.
 * It says what it says; one that is only an ornament takes aria-hidden. */
export function Sticker({ shape = "label", tone = "accent", motion, movable, turn, style, className, ref, ...rest }: Part<HTMLSpanElement> & Turned & {
  shape?: "label" | "round" | "burst" | "tape" | undefined; tone?: "accent" | "ink" | "paper" | "up" | "down" | undefined; motion?: "stick" | "float" | "sway" | undefined; movable?: boolean | undefined;
}) {
  const [element, connect] = useElement<HTMLSpanElement>(ref);
  useEffect(() => movable && element.current ? drag(element.current) : undefined, [movable, element]);
  return <span {...rest} ref={connect} className={cls("kit-sticker", className)} data-shape={shape} data-tone={tone} data-motion={motion} data-movable={movable || undefined} style={css(style, turned(turn))}/>;
}

/** A rubber stamp: words around a ring, a word or a sign in the middle. Read out as one picture. */
export function Stamp({ text, center = "★", tone = "accent", motion, turn, style, ...rest }: Omit<Part<HTMLSpanElement>, "children"> & Turned & {
  text: string; center?: Slot; tone?: "accent" | "ink" | "up" | "down" | undefined; motion?: "stick" | "spin" | undefined;
}) {
  const id = useId();
  return <span role="img" aria-label={text} {...part("kit-stamp", rest)} data-tone={tone} data-motion={motion} style={css(style, turned(turn))}>
    <svg viewBox="0 0 120 120" aria-hidden="true"><path id={id} stroke="none" d="M60 17a43 43 0 1 1-.01 0"/><circle cx="60" cy="60" r="57" strokeWidth="2.6"/><circle cx="60" cy="60" r="52.5"/><circle cx="60" cy="60" r="34"/>
      <text className="kit-stamp-ring" textLength="262"><textPath href={"#" + id}>{text}</textPath></text><text className="kit-stamp-center" x="60" y="67">{center}</text></svg></span>;
}

/** Words under a highlighter. `motion` draws the stroke. */
export function Marker({ motion, ...rest }: Part<HTMLElement> & { motion?: boolean | undefined }) {
  return <mark {...part("kit-marker", rest)} data-motion={motion || undefined}/>;
}

/** A strip that runs round and round; it stops under the pointer and in focus, and stands still for people who want less motion. */
export function Marquee({ label, children, ...rest }: Part<HTMLDivElement> & { label: string }) {
  return <div role="group" tabIndex={0} aria-label={label} {...part("kit-marquee", rest)}><div>{children}</div><div aria-hidden="true" ref={still}>{children}</div></div>;
}
/** React 18 has no `inert` attribute, and writes a wrong one. */
const still = (element: HTMLDivElement | null) => { element?.setAttribute("inert", ""); };

/** Up to seven things held like cards; the one that is pointed at comes out. */
export function Fan(props: Part<HTMLDivElement>) { return <div {...part("kit-fan", props)}/>; }
