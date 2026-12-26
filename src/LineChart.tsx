// One line over time with an area, an optional base line, a crosshair and a readout. SVG: a few
// hundred points, redrawn only when data or width change; the crosshair moves two elements.
import { For, Show, createMemo, createSignal, createUniqueId, onCleanup, onMount, type JSX } from "#solid";
import { give, part, root, styleWith, type Part } from "./presentation";
import "./line.css";
import { bounds, over, pathOf, pointAt, type ChartPoint } from "./line-model";
import { stamps } from "./time";
export type { ChartPoint };


export function LineChart(props: Omit<Part<HTMLDivElement>, "children" | "onPointerMove" | "onPointerLeave" | "onBlur" | "onKeyDown"> & {
  parts?: { svg?: JSX.SvgSVGAttributes<SVGSVGElement> | undefined; tooltip?: Part<HTMLDivElement> | undefined } | undefined;
  points: readonly ChartPoint[]; label: string; format: (value: number) => string;
  /** Reference value (starting balance): drawn as a line and compared in the readout. */
  base?: number | undefined; baseLabel?: string | undefined; compare?: ((value: number, base: number) => string) | undefined;
  /** The period before, or any other line to compare with: thin and dashed, stretched over the same width. */
  before?: readonly ChartPoint[] | undefined; beforeLabel?: string | undefined;
  /** The language of the dates. Without it the nearest `lang` of the page. */ locale?: string | undefined;
  tone?: "up" | "down" | "flat" | undefined; height?: number | undefined; empty?: string | undefined;
}) {
  const id = createUniqueId(), height = () => props.height ?? 230, bottom = 24, top = 12;
  const [width, setWidth] = createSignal(0), [at, setAt] = createSignal(-1);
  let host!: HTMLDivElement;
  const attrs = root(props, ["points", "label", "format", "base", "baseLabel", "compare", "before", "beforeLabel", "tone", "height", "empty", "locale", "parts", "style", "ref"], "kit-line"), svg = part("", props, "svg"), tip = part("kit-tip", props, "tooltip");
  onMount(() => { const size = new ResizeObserver(([entry]) => { if (entry) setWidth(Math.round(entry.contentRect.width)); }); size.observe(host); onCleanup(() => size.disconnect()); });
  const view = createMemo(() => {
    const rows = props.points, w = width();
    if (rows.length < 2 || w < 40) return null;
    const past = props.before ?? [], [lo, hi] = bounds([rows, past], props.base);
    const pad = (hi - lo || Math.abs(hi) * .002 || 1) * .1;
    const min = lo - pad, max = hi + pad, ticks = [max - pad, (min + max) / 2, min + pad];
    const right = Math.min(w * .3, Math.max(...ticks.map(v => props.format(v).length)) * 7 + 12), from = rows[0]!.time, span = Math.max(1, rows.at(-1)!.time - from);
    const x = (time: number) => (time - from) / span * (w - right), y = (value: number) => top + (max - value) / (max - min) * (height() - top - bottom);
    const line = pathOf(rows, w - right, x, y);
    const times = [0, .5, 1].map(f => from + span * f), dates = stamps(props.locale, host);
    return { rows, w, right, x, y, ticks, line, past: past.length > 1 && pathOf(past, w - right, over(past, w - right), y), part: (time: number) => (time - from) / span, area: `${line}L${x(rows.at(-1)!.time).toFixed(1)} ${height() - bottom}L0 ${height() - bottom}Z`, times, stamp: span > 2 * 86_400_000 ? dates.day : dates.minute, moment: dates.moment };
  });
  const hit = () => { const v = view(), i = at(); return v && i >= 0 ? v.rows[Math.min(i, v.rows.length - 1)] : undefined; };
  function move(clientX: number) {
    const v = view();
    if (!v) return;
    const x = clientX - host.getBoundingClientRect().left;
    let lo = 0, hi = v.rows.length - 1;
    while (hi - lo > 1) { const mid = lo + hi >> 1; if (v.x(v.rows[mid]!.time) < x) lo = mid; else hi = mid; }
    setAt(x - v.x(v.rows[lo]!.time) < v.x(v.rows[hi]!.time) - x ? lo : hi);
  }
  const step = (by: number) => { const n = props.points.length; setAt(Math.min(n - 1, Math.max(0, (at() < 0 ? n - 1 : at()) + by))); };
  return <div {...attrs} ref={element => { host = element; give(props.ref, element); }} style={styleWith(props.style, "height", height() + "px")} data-tone={props.tone ?? "flat"} tabindex={0} role="img" aria-label={props.label}
    onPointerMove={event => move(event.clientX)} onPointerLeave={() => setAt(-1)} onBlur={() => setAt(-1)}
    onKeyDown={event => { const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (by) { event.preventDefault(); step(by); } }}>
    <Show when={view()} fallback={<Show when={props.points.length < 2}><p class="kit-line-empty">{props.empty ?? "No data yet"}</p></Show>}>{v => <>
      <svg {...svg} width={v().w} height={height()} aria-hidden="true">
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="kit-line-top"/><stop offset="1" class="kit-line-end"/></linearGradient></defs>
        <For each={v().ticks}>{tick => <><line class="kit-line-grid" x1="0" x2={v().w - v().right} y1={v().y(tick)} y2={v().y(tick)}/>
          <text x={v().w} y={v().y(tick) + 4} text-anchor="end">{props.format(tick)}</text></>}</For>
        <For each={v().times}>{(time, i) => <text x={v().x(time)} y={height() - 5} text-anchor={(["start", "middle", "end"] as const)[i()]}>{v().stamp.format(time)}</text>}</For>
        <path d={v().area} fill={`url(#${id})`}/>
        <Show when={props.base !== undefined}><line class="kit-line-base" x1="0" x2={v().w - v().right} y1={v().y(props.base!)} y2={v().y(props.base!)}/></Show>
        <Show when={v().past}>{d => <path class="kit-line-before" d={d()}/>}</Show>
        <path class="kit-line-path" d={v().line}/>
        <circle class="kit-line-last" r="4.5" cx={v().x(v().rows.at(-1)!.time)} cy={v().y(v().rows.at(-1)!.value)}/>
        <Show when={hit()}>{p => <><line class="kit-line-cross" x1={v().x(p().time)} x2={v().x(p().time)} y1={top} y2={height() - bottom}/>
          <circle class="kit-line-last" r="4.5" cx={v().x(p().time)} cy={v().y(p().value)}/></>}</Show>
      </svg>
      <Show when={hit()}>{p => <div {...tip} style={styleWith(props.parts?.tooltip?.style, "left", Math.min(Math.max(v().x(p().time), 74), v().w - 84) + "px")}>
        <strong>{props.format(p().value)}</strong><span>{v().moment.format(p().time)}</span>
        <Show when={props.base !== undefined && props.compare}><span>{props.compare!(p().value, props.base!)}</span></Show>
        <Show when={pointAt(props.before ?? [], v().part(p().time))}>{was => <span>{props.beforeLabel ?? "Before"} {props.format(was().value)}</span>}</Show></div>}</Show>
    </>}</Show>
  </div>;
}
