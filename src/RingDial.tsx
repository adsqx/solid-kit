// Thin instrument ring, as a static SVG: a hairline, 72 ticks, a dashed
// inner circle and one arc per share. Nothing runs per frame; arcs move only when the data changes.
import { For, createMemo, splitProps, type JSX } from "solid-js";

import { part, root, type Part } from "./presentation";
import "./ring.css";

export type Share = { label: string; value: number; color: string };
const spoke = (inner: number, step: number, keep: (i: number) => boolean) => Array.from({ length: 360 / step }, (_, i) => i).filter(keep).map(i => {
  const a = i * step * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return `M${(inner * c).toFixed(2)} ${(inner * s).toFixed(2)}L${(98 * c).toFixed(2)} ${(98 * s).toFixed(2)}`;
}).join("");
const fine = spoke(95.6, 5, i => i % 6 !== 0), major = spoke(92.4, 5, i => i % 6 === 0);

export function RingDial(props: Omit<Part<HTMLDivElement>, "children"> & { shares: readonly Share[]; label: string; children?: JSX.Element; parts?: { svg?: JSX.SvgSVGAttributes<SVGSVGElement> | undefined; center?: Part<HTMLDivElement> | undefined } | undefined }) {
  const [own, rest] = splitProps(props, ["shares", "label", "children", "parts"]), attrs = root("kit-ring", rest), center = part("kit-ring-center", own, "center"), svg = part("", own, "svg");
  const arcs = createMemo(() => {
    const total = props.shares.reduce((sum, item) => sum + Math.max(0, item.value), 0);
    let from = 0;
    return props.shares.map(item => {
      const sweep = total > 0 ? Math.max(0, item.value) / total * 360 : 0, start = from;
      from += sweep;
      return { ...item, start, sweep };
    });
  });
  return <div {...attrs}>
    <svg {...svg} viewBox="-108 -108 216 216" role="img" aria-label={props.label}>
      <circle r="100" class="kit-ring-line"/><circle r="87" class="kit-ring-dash"/>
      <path d={fine} class="kit-ring-tick"/><path d={major} class="kit-ring-tick" data-major=""/>
      <For each={props.shares.map((_, index) => index)}>{index =>
        <circle r="103.5" pathLength="360" class="kit-ring-arc"
          stroke-dasharray={`${Math.max(0, (arcs()[index]?.sweep ?? 0) - 2)} 360`} style={{ stroke: arcs()[index]?.color, transform: `rotate(${(arcs()[index]?.start ?? 0) - 90}deg)` }}/>}</For>
    </svg>
    <div {...center}>{props.children}</div>
  </div>;
}
