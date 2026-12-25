// Two ends of a range on one line: a price from-to, hours, sizes. Two native ranges, so keys and readers work as with one.
import { splitProps } from "solid-js";
import { moveEnd, nearest, percent, valueAt, type Range } from "./range-model";
import { root, styleWith, type Part } from "./presentation";
import "./range.css";

export type RangeSliderProps = Omit<Part<HTMLDivElement>, "children" | "onChange"> & {
  label: string; value: Range; onValueChange: (value: [number, number]) => void; /** Once a change is over. */ onValueCommit?: ((value: [number, number]) => void) | undefined;
  min?: number | undefined; max?: number | undefined; step?: number | undefined; disabled?: boolean | undefined; name?: string | undefined;
  /** A value in words: "20 €". */ format?: ((value: number) => string) | undefined; lowLabel?: string | undefined; highLabel?: string | undefined;
};
export function RangeSlider(props: RangeSliderProps) {
  const [own] = splitProps(props, ["label", "value", "onValueChange", "onValueCommit", "min", "max", "step", "disabled", "name", "format", "lowLabel", "highLabel"]);
  const attrs = root(props, ["label", "value", "onValueChange", "onValueCommit", "min", "max", "step", "disabled", "name", "format", "lowLabel", "highLabel", "style"], "kit-range");
  const min = () => own.min ?? 0, max = () => own.max ?? 100, step = () => own.step ?? 1, say = (value: number) => own.format?.(value) ?? String(value);
  const move = (end: 0 | 1, to: number) => { const next = moveEnd(own.value, end, to); if (next[0] !== own.value[0] || next[1] !== own.value[1]) own.onValueChange(next); return next; };
  const inputs: HTMLInputElement[] = [];
  // A press on the line, away from the thumbs: the nearer one jumps there and takes the drag.
  let held: 0 | 1 | undefined;
  const at = (event: PointerEvent & { currentTarget: HTMLDivElement }) => valueAt(event.clientX, event.currentTarget.getBoundingClientRect(), min(), max(), step(), getComputedStyle(event.currentTarget).direction === "rtl");
  const end = (which: 0 | 1) => <input ref={element => { inputs[which] = element; }} type="range" name={own.name} min={min()} max={max()} step={step()} value={own.value[which]} disabled={own.disabled}
    aria-label={`${own.label}: ${which ? own.highLabel ?? "to" : own.lowLabel ?? "from"}`} aria-valuetext={own.format?.(own.value[which])}
    onInput={event => { const next = move(which, event.currentTarget.valueAsNumber); event.currentTarget.value = String(next[which]); }}
    onChange={() => own.onValueCommit?.([own.value[0], own.value[1]])}/>;
  return <div role="group" aria-label={own.label} {...attrs} style={styleWith(styleWith(props.style, "--kit-from", percent(own.value[0], min(), max()) + "%"), "--kit-to", percent(own.value[1], min(), max()) + "%")}>
    <span>{own.label}</span><output>{say(own.value[0])} – {say(own.value[1])}</output>
    <div class="kit-range-line"
      onPointerDown={event => {
        if (own.disabled || event.button || event.target instanceof HTMLInputElement) return;
        event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
        const to = at(event); held = nearest(own.value, to); move(held, to); inputs[held]!.focus({ preventScroll: true });
      }}
      onPointerMove={event => { if (held !== undefined) move(held, at(event)); }}
      onPointerUp={() => { if (held !== undefined) own.onValueCommit?.([own.value[0], own.value[1]]); held = undefined; }}
      onPointerCancel={() => { held = undefined; }}><i/>{end(0)}{end(1)}</div></div>;
}
