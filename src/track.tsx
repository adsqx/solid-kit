// A route drawn from a few points: a race track, a parcel's way, a walk. One small SVG; what moves on it is CSS.
import { For, Show, createMemo, flag, type JSX } from "#solid";
import { root, type Data } from "./presentation";
import { trackShape, type TrackPoint } from "./track-model";
import "./track.css";

export type { TrackPoint } from "./track-model";
/** `route`: a bed, a line, the start and a light that runs. `line`: only the line, for a small picture. Without a `label` it is an ornament. */
export function Track(props: Omit<JSX.SvgSVGAttributes<SVGSVGElement>, "children" | "points"> & Data & { points: readonly TrackPoint[]; closed?: boolean | undefined; straight?: boolean | undefined; look?: "route" | "line" | undefined; label?: string | undefined }) {
  const shape = createMemo(() => trackShape(props.points, props.closed, props.straight)), route = () => props.look !== "line";
  const attrs = root(props, ["points", "closed", "straight", "look", "label"], "kit-track", {
    get "data-look"() { return props.look ?? "route"; }, get viewBox() { return shape().box; }, get role() { return props.label ? "img" as const : undefined; }, get "aria-label"() { return props.label; }, get "aria-hidden"() { return flag(props.label ? undefined : true); },
  });
  return <svg {...attrs}><Show when={route()}><path class="kit-track-bed" d={shape().path}/></Show><path class="kit-track-line" pathLength="1" d={shape().path}/>
    <Show when={route()}><path class="kit-track-start" d="M0-3.6V3.6M2.6-1.8L4.8 0L2.6 1.8" transform={`translate(${shape().start.join(" ")}) rotate(${shape().turn})`}/>
      <For each={[1.5, 1.3, 1.1, .9]}>{r => <circle class="kit-track-run" r={r} style={{ "offset-path": `path("${shape().path}")` }}/>}</For></Show></svg>;
}
