import { For, Show, createMemo, createSignal, memoWith } from "#solid";
import { invoke, part, root, type Part } from "./presentation";
import "./line.css";
import "./bars.css";

export type Bar = { label: string; value: number };
/** Amounts next to each other, from a common line; below zero they hang. Plain elements: a change of one value moves one bar.
 * One series needs no legend: say in the card's title what it is. */
export function BarChart(props: Omit<Part<HTMLDivElement>, "children"> & { bars: readonly Bar[]; label: string; format?: ((value: number) => string) | undefined; /** Colours gains and losses. */ signed?: boolean | undefined; height?: string | undefined; parts?: { tooltip?: Part<HTMLDivElement> | undefined } | undefined }) {
  const attrs = root(props, ["bars", "label", "format", "signed", "height", "parts", "onPointerLeave", "onBlur", "onKeyDown"], "kit-bars"), tip = part("kit-tip", props, "tooltip"), [at, set] = createSignal(-1);
  const say = (value: number) => props.format?.(value) ?? String(value);
  const scale = memoWith(() => { let low = 0, high = 0; for (const { value } of props.bars) { if (value < low) low = value; if (value > high) high = value; } return { low, span: high - low || 1 }; }, (a, b) => a.low === b.low && a.span === b.span);
  const zero = () => -scale().low / scale().span * 100;
  const step = (by: number) => set(now => Math.min(props.bars.length - 1, Math.max(0, now < 0 ? (by > 0 ? 0 : props.bars.length - 1) : now + by)));
  return <div role="group" aria-label={props.label} tabindex={0} {...attrs} onPointerLeave={event => { invoke(props.onPointerLeave, event); set(-1); }} onBlur={event => { invoke(props.onBlur, event); set(-1); }} onKeyDown={event => { invoke(props.onKeyDown, event); const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (by && !event.defaultPrevented) { event.preventDefault(); step(by); } }}>
    <ul style={{ height: props.height ?? "12rem", "--zero": zero() + "%" }}><For each={props.bars.map((_, index) => index)}>{index => {
      const bar = () => props.bars[index] ?? { label: "", value: 0 };
      return <li onPointerEnter={() => set(index)} data-on={at() === index || undefined} aria-label={bar().label + ": " + say(bar().value)}><i data-down={bar().value < 0 || undefined} data-tone={props.signed ? bar().value < 0 ? "down" : "up" : undefined}
        style={{ "--size": Math.abs(bar().value) / scale().span }}/><span aria-hidden="true">{bar().label}</span></li>; }}</For></ul>
    <Show when={at() >= 0 && props.bars[at()]}>{bar => <div role="status" {...tip} style={{ left: `clamp(3.5rem, ${(at() + .5) / props.bars.length * 100}%, 100% - 3.5rem)` }}><strong>{say(bar().value)}</strong><span>{bar().label}</span></div>}</Show></div>;
}

/** The shape of a series in a line of text or a table cell. The numbers belong next to it. `fill`: as wide and as high as its box. */
export function Sparkline(props: Omit<Part<HTMLSpanElement>, "children"> & { values: readonly number[]; label?: string | undefined; tone?: "up" | "down" | "flat" | undefined; fill?: boolean | undefined }) {
  const said = () => props.label ?? props["aria-label"], attrs = root(props, ["values", "label", "tone", "fill"], "kit-spark", {
    get "data-fill"() { return props.fill || undefined; },
    get role() { return said() ? "img" : undefined; }, get "aria-label"() { return said(); }, get "aria-hidden"() { return said() ? undefined : "true"; }, get "data-tone"() { return props.tone ?? "flat"; },
  });
  const path = createMemo(() => { const values = props.values; let low = Infinity, high = -Infinity; for (const value of values) { if (value < low) low = value; if (value > high) high = value; }
    return values.map((value, index) => `${index ? "L" : "M"}${(index / Math.max(1, values.length - 1) * 100).toFixed(1)} ${(22 - (value - low) / (high - low || 1) * 20).toFixed(1)}`).join(""); });
  return <span {...attrs}><svg viewBox="0 0 100 24" preserveAspectRatio="none"><path d={path()}/></svg></span>;
}
