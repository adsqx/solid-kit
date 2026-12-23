/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useMemo, type SVGProps } from "react";
import { part, type Part } from "./presentation";
import "../../src/ring.css";

export type Share = { label: string; value: number; color: string };
const spoke = (inner: number, step: number, keep: (i: number) => boolean) => Array.from({ length: 360 / step }, (_, i) => i).filter(keep).map(i => {
  const a = i * step * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return `M${(inner * c).toFixed(2)} ${(inner * s).toFixed(2)}L${(98 * c).toFixed(2)} ${(98 * s).toFixed(2)}`;
}).join("");
const fine = /* @__PURE__ */ spoke(95.6, 5, i => i % 6 !== 0), major = /* @__PURE__ */ spoke(92.4, 5, i => i % 6 === 0);
export function RingDial({ label, shares, parts, children, ...rest }: Part<HTMLDivElement> & {
  shares: readonly Share[]; label: string; parts?: { svg?: SVGProps<SVGSVGElement> | undefined; center?: Part<HTMLDivElement> | undefined } | undefined;
}) {
  const arcs = useMemo(() => {
    const total = shares.reduce((sum, item) => sum + Math.max(0, item.value), 0);
    let from = 0;
    return shares.map(({ value, color }, index) => {
      const sweep = total > 0 ? Math.max(0, value) / total * 360 : 0, start = from;
      from += sweep;
      return <circle key={index} r="103.5" pathLength="360" className="kit-ring-arc"
        strokeDasharray={`${Math.max(0, sweep - 2)} 360`} style={{ stroke: color, transform: `rotate(${start - 90}deg)` }}/>;
    });
  }, [shares]);
  return <div {...part("kit-ring", rest)}>
    <svg {...parts?.svg} viewBox="-108 -108 216 216" role="img" aria-label={label}>
      <circle r="100" className="kit-ring-line"/><circle r="87" className="kit-ring-dash"/>
      <path d={fine} className="kit-ring-tick"/><path d={major} className="kit-ring-tick" data-major=""/>{arcs}
    </svg>
    <div {...part("kit-ring-center", parts?.center)}>{children}</div>
  </div>;
}
