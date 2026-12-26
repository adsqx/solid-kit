/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { memo, useMemo, useState } from "react";
import { css, part, type Part } from "./presentation";
import "../../src/line.css";
import "../../src/bars.css";

export type Bar = { label: string; value: number };
export function BarChart({ bars, label, format = String, signed, height = "12rem", parts, onPointerLeave, onBlur, onKeyDown, ...rest }: Omit<Part<HTMLDivElement>, "children"> & {
  bars: readonly Bar[]; label: string; format?: ((value: number) => string) | undefined; signed?: boolean | undefined; height?: string | undefined;
  parts?: { tooltip?: Part<HTMLDivElement> | undefined } | undefined;
}) {
  const [at, set] = useState(-1), hit = bars[at];
  const { low, span } = useMemo(() => {
    let low = 0, high = 0;
    for (const { value } of bars) { if (value < low) low = value; if (value > high) high = value; }
    return { low, span: high - low || 1 };
  }, [bars]);
  return <div role="group" aria-label={label} tabIndex={0} {...part("kit-bars", rest)}
    onPointerLeave={event => { onPointerLeave?.(event); set(-1); }} onBlur={event => { onBlur?.(event); set(-1); }}
    onKeyDown={event => {
      onKeyDown?.(event);
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (by && !event.defaultPrevented) {
        event.preventDefault();
        set(now => Math.min(bars.length - 1, Math.max(0, now < 0 ? (by > 0 ? 0 : bars.length - 1) : now + by)));
      }
    }}>
    <ul style={css(undefined, { height, "--zero": -low / span * 100 + "%" })}>{bars.map((bar, index) =>
      <li key={index} onPointerEnter={() => set(index)} data-on={at === index || undefined} aria-label={bar.label + ": " + format(bar.value)}>
        <i data-down={bar.value < 0 || undefined} data-tone={signed ? bar.value < 0 ? "down" : "up" : undefined}
          style={css(undefined, { "--size": Math.abs(bar.value) / span })}/><span aria-hidden="true">{bar.label}</span>
      </li>)}</ul>
    {hit && <div role="status" {...part("kit-tip", parts?.tooltip)} style={css(parts?.tooltip?.style, { left: `clamp(3.5rem, ${(at + .5) / bars.length * 100}%, 100% - 3.5rem)` })}>
      <strong>{format(hit.value)}</strong><span>{hit.label}</span></div>}
  </div>;
}
export const Sparkline = /* @__PURE__ */ memo(function Sparkline({ values, "aria-label": said, label = said, tone = "flat", fill, ...rest }: Omit<Part<HTMLSpanElement>, "children"> & {
  values: readonly number[]; label?: string | undefined; tone?: "up" | "down" | "flat" | undefined; /** As wide and as high as its box. */ fill?: boolean | undefined;
}) {
  const path = useMemo(() => {
    let low = Infinity, high = -Infinity;
    for (const value of values) { if (value < low) low = value; if (value > high) high = value; }
    return values.map((value, i) => `${i ? "L" : "M"}${(i / Math.max(1, values.length - 1) * 100).toFixed(1)} ${(22 - (value - low) / (high - low || 1) * 20).toFixed(1)}`).join("");
  }, [values]);
  return <span {...part("kit-spark", rest)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-tone={tone} data-fill={fill || undefined}>
    <svg viewBox="0 0 100 24" preserveAspectRatio="none"><path d={path}/></svg>
  </span>;
});
