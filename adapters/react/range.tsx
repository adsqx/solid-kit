/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useRef, type PointerEvent } from "react";
import { moveEnd, nearest, percent, valueAt, type Range } from "../../src/range-model";
import { css, part, type Part } from "./presentation";
import "../../src/range.css";

export type RangeSliderProps = Omit<Part<HTMLDivElement>, "children" | "onChange"> & {
  label: string; value: Range; onValueChange: (value: [number, number]) => void; /** Once a change is over. */ onValueCommit?: ((value: [number, number]) => void) | undefined;
  min?: number | undefined; max?: number | undefined; step?: number | undefined; disabled?: boolean | undefined; name?: string | undefined;
  /** A value in words: "20 €". */ format?: ((value: number) => string) | undefined; lowLabel?: string | undefined; highLabel?: string | undefined;
};
export function RangeSlider({ label, value, onValueChange, onValueCommit, min = 0, max = 100, step = 1, disabled, name, format, lowLabel = "from", highLabel = "to", style, ...rest }: RangeSliderProps) {
  const say = (one: number) => format?.(one) ?? String(one);
  // Events can come before the next render, so the newest value is kept here.
  const current = useRef(value);
  current.current = value;
  const move = (end: 0 | 1, to: number) => {
    const next = moveEnd(current.current, end, to);
    if (next[0] !== current.current[0] || next[1] !== current.current[1]) { current.current = next; onValueChange(next); }
  };
  const commit = () => onValueCommit?.([current.current[0], current.current[1]]);
  const inputs = useRef<(HTMLInputElement | null)[]>([]), held = useRef<0 | 1>(undefined);
  const at = (event: PointerEvent<HTMLDivElement>) => valueAt(event.clientX, event.currentTarget.getBoundingClientRect(), min, max, step, getComputedStyle(event.currentTarget).direction === "rtl");
  const end = (which: 0 | 1) => <input ref={node => { inputs.current[which] = node; }} type="range" name={name} min={min} max={max} step={step} value={value[which]} disabled={disabled}
    aria-label={`${label}: ${which ? highLabel : lowLabel}`} aria-valuetext={format?.(value[which])}
    onChange={event => move(which, event.currentTarget.valueAsNumber)} onPointerUp={commit} onKeyUp={commit}/>;
  return <div role="group" aria-label={label} {...part("kit-range", rest)} style={css(style, { "--kit-from": percent(value[0], min, max) + "%", "--kit-to": percent(value[1], min, max) + "%" })}>
    <span>{label}</span><output>{say(value[0])} – {say(value[1])}</output>
    <div className="kit-range-line"
      onPointerDown={event => {
        if (disabled || event.button || event.target instanceof HTMLInputElement) return;
        event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
        const to = at(event); held.current = nearest(current.current, to); move(held.current, to); inputs.current[held.current]?.focus({ preventScroll: true });
      }}
      onPointerMove={event => { if (held.current !== undefined) move(held.current, at(event)); }}
      onPointerUp={() => { if (held.current !== undefined) commit(); held.current = undefined; }}
      onPointerCancel={() => { held.current = undefined; }}><i/>{end(0)}{end(1)}</div></div>;
}
