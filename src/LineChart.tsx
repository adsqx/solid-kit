// One line over time with an area, an optional base line, a crosshair and a readout. SVG: a few
// hundred points, redrawn only when data or width change; the crosshair moves two elements.
import { For, Show, createMemo, createUniqueId, onCleanup, onMount, splitProps, type JSX } from "solid-js";
import { createSolidStore } from "@adsq/solid-signal-store";
import { part, styleWith, type Part } from "./presentation";
import { stamps } from "./time";

export type ChartPoint = { time: number; value: number };
let instance = 0;

export function LineChart(props: Omit<Part<HTMLDivElement>, "children" | "onPointerMove" | "onPointerLeave" | "onBlur" | "onKeyDown"> & {
  parts?: { svg?: JSX.SvgSVGAttributes<SVGSVGElement>; tooltip?: Part<HTMLDivElement> };
  points: readonly ChartPoint[]; label: string; format: (value: number) => string;
  /** Reference value (starting balance): drawn as a line and compared in the readout. */
  base?: number; baseLabel?: string; compare?: (value: number, base: number) => string;
  tone?: "up" | "down" | "flat"; height?: number; empty?: string;
}) {
  const id = createUniqueId(), height = () => props.height ?? 230, bottom = 24, top = 12;
  const box = createSolidStore({ width: 0, at: -1 }, "line-chart:" + ++instance), { store: s } = box, d = s.$draft;
  let host!: HTMLDivElement;
  const [, attrs] = splitProps(props, ["points", "label", "format", "base", "baseLabel", "compare", "tone", "height", "empty", "parts", "style", "ref"]);
  onMount(() => { const size = new ResizeObserver(([entry]) => { if (entry) d.width = Math.round(entry.contentRect.width); }); size.observe(host); onCleanup(() => size.disconnect()); });
  onCleanup(() => box.destroy());
  const view = createMemo(() => {
    const rows = props.points, w = s.width();
    if (rows.length < 2 || w < 40) return null;
    const values = rows.map(p => p.value).concat(props.base ?? []);
    const lo = Math.min(...values), hi = Math.max(...values), pad = (hi - lo || Math.abs(hi) * .002 || 1) * .1;
    const min = lo - pad, max = hi + pad, ticks = [max - pad, (min + max) / 2, min + pad];
    const right = Math.min(w * .3, Math.max(...ticks.map(v => props.format(v).length)) * 7 + 12), from = rows[0]!.time, span = Math.max(1, rows.at(-1)!.time - from);
    const x = (time: number) => (time - from) / span * (w - right), y = (value: number) => top + (max - value) / (max - min) * (height() - top - bottom);
    const line = rows.map((p, i) => (i ? "L" : "M") + x(p.time).toFixed(1) + " " + y(p.value).toFixed(1)).join("");
    const times = [0, .5, 1].map(f => from + span * f);
    return { rows, w, right, x, y, ticks, line, area: `${line}L${x(rows.at(-1)!.time).toFixed(1)} ${height() - bottom}L0 ${height() - bottom}Z`, times, stamp: span > 2 * 86_400_000 ? stamps().day : stamps().minute };
  });
  const hit = () => { const v = view(), i = s.at(); return v && i >= 0 ? v.rows[Math.min(i, v.rows.length - 1)] : undefined; };
  function move(clientX: number) {
    const v = view();
    if (!v) return;
    const at = clientX - host.getBoundingClientRect().left;
    let lo = 0, hi = v.rows.length - 1;
    while (hi - lo > 1) { const mid = lo + hi >> 1; if (v.x(v.rows[mid]!.time) < at) lo = mid; else hi = mid; }
    d.at = at - v.x(v.rows[lo]!.time) < v.x(v.rows[hi]!.time) - at ? lo : hi;
  }
  const step = (by: number) => { const n = props.points.length; d.at = Math.min(n - 1, Math.max(0, (s.$draft.at < 0 ? n - 1 : s.$draft.at) + by)); };
  return <div {...part("kit-line", () => attrs)} ref={element => { host = element; if (typeof props.ref === "function") props.ref(element); }} style={styleWith(props.style, "height", height() + "px")} data-tone={props.tone ?? "flat"} tabIndex={0} role="img" aria-label={props.label}
    onPointerMove={event => move(event.clientX)} onPointerLeave={() => { d.at = -1; }} onBlur={() => { d.at = -1; }}
    onKeyDown={event => { const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (by) { event.preventDefault(); step(by); } }}>
    <Show when={view()} fallback={<p class="kit-line-empty">{props.empty ?? "No data yet"}</p>}>{v => <>
      <svg {...props.parts?.svg} width={v().w} height={height()} aria-hidden="true">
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
      <Show when={hit()}>{p => <div {...part("kit-tip", () => props.parts?.tooltip)} style={styleWith(props.parts?.tooltip?.style, "left", Math.min(Math.max(v().x(p().time), 74), v().w - 84) + "px")}>
        <strong>{props.format(p().value)}</strong><span>{stamps().moment.format(p().time)}</span>
        <Show when={props.base !== undefined && props.compare}><span>{props.compare!(p().value, props.base!)}</span></Show></div>}</Show>
    </>}</Show>
  </div>;
}
