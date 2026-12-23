/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useState, useLayoutEffect, useRef } from "react";
import { KitButton } from "./button";
import { BackIcon, NextIcon } from "./icons";
import { css, part, useCurrent, useElement, type Part, type Slot } from "./presentation";
import "../../src/layout.css";

type Box = Part<HTMLDivElement>;
export function Separator({ vertical, label, ...rest }: Omit<Box, "children"> & { vertical?: boolean | undefined; label?: Slot }) {
  return <div role="separator" aria-orientation={vertical ? "vertical" : undefined} {...part("kit-separator", rest)}>{label}</div>;
}
export function ButtonGroup({ label, vertical, ...rest }: Box & { label?: string | undefined; vertical?: boolean | undefined }) {
  return <div role="group" aria-label={label} {...part("kit-group", rest)} data-vertical={vertical || undefined}/>;
}
export function AspectRatio({ ratio, style, ...rest }: Box & { ratio: number }) {
  return <div {...part("kit-ratio", rest)} style={{ ...style, aspectRatio: String(ratio) }}/>;
}
export function ScrollArea({ label, ...rest }: Box & { label: string }) {
  return <div tabIndex={0} role="region" aria-label={label} {...part("kit-scroll", rest)}/>;
}
export function Prose(props: Box) { return <div {...part("kit-prose", props)}/>; }
export function Split({ first, second, label, vertical, value, min = 10, max = 90, onChange, style, ref, ...rest }: Omit<Box, "children" | "onChange"> & {
  first: Slot; second: Slot; label: string; vertical?: boolean | undefined; value?: number | undefined; min?: number | undefined; max?: number | undefined; onChange?: ((value: number) => void) | undefined;
}) {
  const [host, connect] = useElement(ref), [moved, move] = useState(value ?? 50);
  const at = value !== undefined && onChange ? value : moved;
  function set(raw: number) {
    const next = Math.round(Math.min(max, Math.max(min, raw)) * 10) / 10;
    if (Number.isFinite(next) && next !== at) { move(next); onChange?.(next); }
  }
  const rtl = () => !vertical && getComputedStyle(host.current!).direction === "rtl";
  return <div {...part("kit-split", rest)} ref={connect} data-vertical={vertical || undefined} style={css(style, { "--at": at + "%" })}>
    <div>{first}</div>
    <div role="separator" tabIndex={0} className="kit-split-bar" aria-label={label} aria-orientation={vertical ? "horizontal" : "vertical"} aria-valuenow={Math.round(at)} aria-valuemin={min} aria-valuemax={max}
      onPointerDown={event => { event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={event => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const box = host.current!.getBoundingClientRect(), fraction = vertical ? (event.clientY - box.top) / box.height : (event.clientX - box.left) / box.width;
        set((rtl() ? 1 - fraction : fraction) * 100);
      }}
      onKeyDown={event => {
        const by = { ArrowLeft: rtl() ? 5 : -5, ArrowRight: rtl() ? -5 : 5, ArrowUp: -5, ArrowDown: 5, Home: -100, End: 100 }[event.key];
        if (by) { event.preventDefault(); set(at + by); }
      }}/>
    <div>{second}</div>
  </div>;
}
export function Carousel({ label, backLabel = "Previous", nextLabel = "Next", slideLabel, onChange, children, parts, ...rest }: Omit<Box, "onChange"> & {
  label: string; backLabel?: string | undefined; nextLabel?: string | undefined; slideLabel?: ((index: number, count: number) => string) | undefined;
  onChange?: ((index: number) => void) | undefined; parts?: { track?: Part<HTMLDivElement> | undefined } | undefined;
}) {
  const [strip, connect] = useElement(parts?.track?.ref), at = useRef(0), [ends, setEnds] = useState(1);
  const change = useCurrent(onChange);
  useLayoutEffect(() => {
    const track = strip.current!;
    const look = () => {
      const box = track.getBoundingClientRect(), rtl = getComputedStyle(track).direction === "rtl";
      let distance = Infinity, now = 0;
      Array.from(track.children).forEach((slide, i) => {
        const rect = slide.getBoundingClientRect(), away = Math.abs(rtl ? box.right - rect.right : rect.left - box.left);
        if (away < distance) { distance = away; now = i; }
      });
      const left = Math.abs(track.scrollLeft);
      setEnds(Number(left < 2) + 2 * Number(left > track.scrollWidth - track.clientWidth - 2));
      if (now !== at.current) { at.current = now; change.current?.(now); }
    };
    const name = () => {
      Array.from(track.children).forEach((slide, index, all) => {
        if (slide.hasAttribute("role") && !slide.hasAttribute("data-kit-slide")) return;
        slide.setAttribute("data-kit-slide", ""); slide.setAttribute("role", "group"); slide.setAttribute("aria-roledescription", "slide");
        slide.setAttribute("aria-label", slideLabel?.(index, all.length) ?? `${index + 1} / ${all.length}`);
      });
      look();
    };
    const size = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(look), slides = new MutationObserver(name);
    name(); size?.observe(track); slides.observe(track, { childList: true });
    track.addEventListener("scroll", look, { passive: true });
    return () => { size?.disconnect(); slides.disconnect(); track.removeEventListener("scroll", look); };
  }, [strip, slideLabel, change]);
  const go = (step: number) => strip.current?.children[at.current + step]?.scrollIntoView({
    behavior: window.matchMedia?.("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "nearest", inline: "start"
  });
  return <div role="region" aria-roledescription="carousel" aria-label={label} {...part("kit-carousel", rest)}>
    <div tabIndex={0} role="group" aria-label={label} {...part("kit-carousel-track", parts?.track)} ref={connect}>{children}</div>
    <KitButton look="icon" className="kit-carousel-back" aria-label={backLabel} disabled={!!(ends & 1)} onClick={() => go(-1)}><BackIcon/></KitButton>
    <KitButton look="icon" className="kit-carousel-next" aria-label={nextLabel} disabled={!!(ends & 2)} onClick={() => go(1)}><NextIcon/></KitButton></div>;
}
