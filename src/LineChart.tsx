// One line over time with an area, an optional base line, a crosshair and a readout. SVG: a few
// hundred points, redrawn only when data or width change; the crosshair moves two elements.
import { For, Show, createMemo, createSignal, createUniqueId, onCleanup, onMount, splitProps, type JSX } from "solid-js";
import { give, part, root, styleWith, type Part } from "./presentation";
import "./line.css";
import { stamps } from "./time";

export type ChartPoint = { time: number; value: number };
/** More points than the line has pixels: of each pixel's points keep the lowest and the highest, so no peak is lost. */
function thin(rows: readonly ChartPoint[], pixels: number): readonly ChartPoint[] {
  if (rows.length <= pixels * 2) return rows;
  const step = Math.ceil(rows.length / pixels), kept: ChartPoint[] = [rows[0]!];
  for (let from = 1; from < rows.length - 1; from += step) {
    let low = from, high = from;
    for (let i = from; i < Math.min(from + step, rows.length - 1); i++) { if (rows[i]!.value < rows[low]!.value) low = i; if (rows[i]!.value > rows[high]!.value) high = i; }
    kept.push(rows[Math.min(low, high)]!);
    if (low !== high) kept.push(rows[Math.max(low, high)]!);
  }
  kept.push(rows.at(-1)!);
  return kept;
}

export function LineChart(props: Omit<Part<HTMLDivElement>, "children" | "onPointerMove" | "onPointerLeave" | "onBlur" | "onKeyDown"> & {
  parts?: { svg?: JSX.SvgSVGAttributes<SVGSVGElement> | undefined; tooltip?: Part<HTMLDivElement> | undefined } | undefined;
  points: readonly ChartPoint[]; label: string; format: (value: number) => string;
  /** Reference value (starting balance): drawn as a line and compared in the readout. */
  base?: number | undefined; baseLabel?: string | undefined; compare?: ((value: number, base: number) => string) | undefined;
  tone?: "up" | "down" | "flat" | undefined; height?: number | undefined; empty?: string | undefined;
}) {
  const id = createUniqueId(), height = () => props.height ?? 230, bottom = 24, top = 12;
  const [width, setWidth] = createSignal(0), [at, setAt] = createSignal(-1);
  let host!: HTMLDivElement;
  const [own, rest] = splitProps(props, ["points", "label", "format", "base", "baseLabel", "compare", "tone", "height", "empty", "parts", "style", "ref"]), attrs = root("kit-line", rest), svg = part("", own, "svg"), tip = part("kit-tip", own, "tooltip");
  onMount(() => { const size = new ResizeObserver(([entry]) => { if (entry) setWidth(Math.round(entry.contentRect.width)); }); size.observe(host); onCleanup(() => size.disconnect()); });
  const view = createMemo(() => {
    const rows = props.points, w = width();
    if (rows.length < 2 || w < 40) return null;
    let lo = props.base ?? Infinity, hi = props.base ?? -Infinity;
    for (const { value } of rows) { if (value < lo) lo = value; if (value > hi) hi = value; }
    const pad = (hi - lo || Math.abs(hi) * .002 || 1) * .1;
    const min = lo - pad, max = hi + pad, ticks = [max - pad, (min + max) / 2, min + pad];
    const right = Math.min(w * .3, Math.max(...ticks.map(v => props.format(v).length)) * 7 + 12), from = rows[0]!.time, span = Math.max(1, rows.at(-1)!.time - from);
    const x = (time: number) => (time - from) / span * (w - right), y = (value: number) => top + (max - value) / (max - min) * (height() - top - bottom);
    const line = thin(rows, w - right).map((p, i) => (i ? "L" : "M") + x(p.time).toFixed(1) + " " + y(p.value).toFixed(1)).join("");
    const times = [0, .5, 1].map(f => from + span * f);
    return { rows, w, right, x, y, ticks, line, area: `${line}L${x(rows.at(-1)!.time).toFixed(1)} ${height() - bottom}L0 ${height() - bottom}Z`, times, stamp: span > 2 * 86_400_000 ? stamps().day : stamps().minute };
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
  return <div {...attrs} ref={element => { host = element; give(props.ref, element); }} style={styleWith(props.style, "height", height() + "px")} data-tone={props.tone ?? "flat"} tabIndex={0} role="img" aria-label={props.label}
    onPointerMove={event => move(event.clientX)} onPointerLeave={() => setAt(-1)} onBlur={() => setAt(-1)}
    onKeyDown={event => { const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (by) { event.preventDefault(); step(by); } }}>
    <Show when={view()} fallback={<p class="kit-line-empty">{props.empty ?? "No data yet"}</p>}>{v => <>
      <svg {...svg} width={v().w} height={height()} aria-hidden="true">
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="kit-line-top"/><stop offset="1" class="kit-line-end"/></linearGradient></defs>
        <For each={v().ticks}>{tick => <><line class="kit-line-grid" x1="0" x2={v().w - v().right} y1={v().y(tick)} y2={v().y(tick)}/>
          <text x={v().w} y={v().y(tick) + 4} text-anchor="end">{props.format(tick)}</text></>}</For>
        <For each={v().times}>{(time, i) => <text x={v().x(time)} y={height() - 5} text-anchor={(["start", "middle", "end"] as const)[i()]}>{v().stamp.format(time)}</text>}</For>
        <path d={v().area} fill={`url(#${id})`}/>
        <Show when={props.base !== undefined}><line class="kit-line-base" x1="0" x2={v().w - v().right} y1={v().y(props.base!)} y2={v().y(props.base!)}/></Show>
        <path class="kit-line-path" d={v().line}/>
        <circle class="kit-line-last" r="4.5" cx={v().x(v().rows.at(-1)!.time)} cy={v().y(v().rows.at(-1)!.value)}/>
        <Show when={hit()}>{p => <><line class="kit-line-cross" x1={v().x(p().time)} x2={v().x(p().time)} y1={top} y2={height() - bottom}/>
          <circle class="kit-line-last" r="4.5" cx={v().x(p().time)} cy={v().y(p().value)}/></>}</Show>
      </svg>
      <Show when={hit()}>{p => <div {...tip} style={styleWith(props.parts?.tooltip?.style, "left", Math.min(Math.max(v().x(p().time), 74), v().w - 84) + "px")}>
        <strong>{props.format(p().value)}</strong><span>{stamps().moment.format(p().time)}</span>
        <Show when={props.base !== undefined && props.compare}><span>{props.compare!(p().value, props.base!)}</span></Show></div>}</Show>
    </>}</Show>
  </div>;
}
