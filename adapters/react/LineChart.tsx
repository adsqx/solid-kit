/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { Fragment, useId, useLayoutEffect, useMemo, useState, type SVGProps } from "react";
import { css, part, useElement, type Part } from "./presentation";
import "../../src/line.css";
import { bounds, over, pathOf, pointAt, type ChartPoint } from "../../src/line-model";
import { stamps } from "../../src/time";
export type { ChartPoint };


export function LineChart(props: Omit<Part<HTMLDivElement>, "children"> & {
  parts?: { svg?:  SVGProps<SVGSVGElement> | undefined; tooltip?: Part<HTMLDivElement> | undefined } | undefined;
  points: readonly ChartPoint[]; label: string; format: (value: number) => string;
  /** Reference value (starting balance): drawn as a line and compared in the readout. */
  base?: number | undefined; baseLabel?: string | undefined; compare?: ((value: number, base: number) => string) | undefined;
  /** The period before, or any other line to compare with: thin and dashed, stretched over the same width. */
  before?: readonly ChartPoint[] | undefined; beforeLabel?: string | undefined;
  /** The language of the dates. Without it the nearest `lang` of the page. */ locale?: string | undefined;
  tone?: "up" | "down" | "flat" | undefined; height?: number | undefined; empty?: string | undefined;
}) {
  const { points, label, format, base, baseLabel, compare, before, beforeLabel = "Before", tone = "flat", height = 230, empty, locale, parts, style, ref, onPointerMove, onPointerLeave, onBlur, onKeyDown, ...rest } = props;
  const [host, connect] = useElement(ref), id = useId(), bottom = 24, top = 12;
  const [width, setWidth] = useState(0), [at, setAt] = useState(-1);
  useLayoutEffect(() => {
    const node = host.current!;
    setWidth(node.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const size = new ResizeObserver(([entry]) => { if (entry) setWidth(Math.round(entry.contentRect.width)); });
    size.observe(node);
    return () => size.disconnect();
  }, [host]);
  // The axis labels and paths are stable while the crosshair moves.
  const view = useMemo(() => {
    const rows = points, w = width;
    if (rows.length < 2 || w < 40) return null;
    const past = before ?? [], [lo, hi] = bounds([rows, past], base);
    const pad = (hi - lo || Math.abs(hi) * .002 || 1) * .1;
    const min = lo - pad, max = hi + pad, ticks = [max - pad, (min + max) / 2, min + pad];
    const right = Math.min(w * .3, Math.max(...ticks.map(v => format(v).length)) * 7 + 12), from = rows[0]!.time, span = Math.max(1, rows.at(-1)!.time - from);
    const x = (time: number) => (time - from) / span * (w - right), y = (value: number) => top + (max - value) / (max - min) * (height - top - bottom);
    const line = pathOf(rows, w - right, x, y);
    const times = [0, .5, 1].map(f => from + span * f);
    const last = rows.at(-1)!, dates = stamps(locale, host.current), stamp = span > 2 * 86_400_000 ? dates.day : dates.minute;
    const area = `${line}L${x(last.time).toFixed(1)} ${height - bottom}L0 ${height - bottom}Z`;
    const plot = <>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="kit-line-top"/><stop offset="1" className="kit-line-end"/></linearGradient></defs>
      {ticks.map((tick, i) => <Fragment key={i}><line className="kit-line-grid" x1="0" x2={w - right} y1={y(tick)} y2={y(tick)}/>
        <text x={w} y={y(tick) + 4} textAnchor="end">{format(tick)}</text></Fragment>)}
      {times.map((time, i) => <text key={i} x={x(time)} y={height - 5} textAnchor={(["start", "middle", "end"] as const)[i]}>{stamp.format(time)}</text>)}
      <path d={area} fill={`url(#${id})`}/>
      {base !== undefined && <line className="kit-line-base" x1="0" x2={w - right} y1={y(base)} y2={y(base)} aria-label={baseLabel}/>}
      {past.length > 1 && <path className="kit-line-before" d={pathOf(past, w - right, over(past, w - right), y)}/>}
      <path className="kit-line-path" d={line}/>
      <circle className="kit-line-last" r="4.5" cx={x(last.time)} cy={y(last.value)}/>
    </>;
    return { rows, w, x, y, plot, moment: dates.moment, part: (time: number) => (time - from) / span };
  }, [points, width, height, format, base, baseLabel, before, id, locale, host]);
  const hit = view?.rows[at], was = view && hit && pointAt(before ?? [], view.part(hit.time));
  function move(clientX: number) {
    const v = view;
    if (!v) return;
    const x = clientX - host.current!.getBoundingClientRect().left;
    let lo = 0, hi = v.rows.length - 1;
    while (hi - lo > 1) { const mid = lo + hi >> 1; if (v.x(v.rows[mid]!.time) < x) lo = mid; else hi = mid; }
    setAt(x - v.x(v.rows[lo]!.time) < v.x(v.rows[hi]!.time) - x ? lo : hi);
  }
  return <div {...part("kit-line", rest)} ref={connect} style={css(style, { height })} data-tone={tone} tabIndex={0} role="img" aria-label={label}
    onPointerMove={event => { onPointerMove?.(event); if (!event.defaultPrevented) move(event.clientX); }}
    onPointerLeave={event => { onPointerLeave?.(event); setAt(-1); }} onBlur={event => { onBlur?.(event); setAt(-1); }}
    onKeyDown={event => {
      onKeyDown?.(event);
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!by || event.defaultPrevented) return;
      event.preventDefault();
      setAt(now => Math.min(points.length - 1, Math.max(0, (now < 0 ? points.length - 1 : now) + by)));
    }}>
    {view ? <>
      <svg {...parts?.svg} width={view.w} height={height} aria-hidden="true">
        {view.plot}
        {hit && <><line className="kit-line-cross" x1={view.x(hit.time)} x2={view.x(hit.time)} y1={top} y2={height - bottom}/>
          <circle className="kit-line-last" r="4.5" cx={view.x(hit.time)} cy={view.y(hit.value)}/></>}
      </svg>
      {hit && <div role="status" {...part("kit-tip", parts?.tooltip)} style={css(parts?.tooltip?.style, { left: Math.min(Math.max(view.x(hit.time), 74), view.w - 84) })}>
        <strong>{format(hit.value)}</strong><span>{view.moment.format(hit.time)}</span>
        {base !== undefined && compare && <span>{compare(hit.value, base)}</span>}
        {was && <span>{beforeLabel} {format(was.value)}</span>}</div>}
    </> : points.length < 2 && <p className="kit-line-empty">{empty ?? "No data yet"}</p>}
  </div>;
}
