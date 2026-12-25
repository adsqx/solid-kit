/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useMemo } from "react";
import { part, type Native } from "./presentation";
import { trackShape, type TrackPoint } from "../../src/track-model";
import "../../src/track.css";

export type { TrackPoint } from "../../src/track-model";
/** `route`: a bed, a line, the start and a light that runs. `line`: only the line, for a small picture. Without a `label` it is an ornament. */
export function Track({ points, closed = false, straight = false, look = "route", label, ...rest }: Omit<Native<"svg">, "children" | "points"> & {
  points: readonly TrackPoint[]; closed?: boolean | undefined; straight?: boolean | undefined; look?: "route" | "line" | undefined; label?: string | undefined;
}) {
  const shape = useMemo(() => trackShape(points, closed, straight), [points, closed, straight]), route = look === "route";
  return <svg {...part("kit-track", rest)} data-look={look} viewBox={shape.box} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    {route && <path className="kit-track-bed" d={shape.path}/>}<path className="kit-track-line" pathLength="1" d={shape.path}/>
    {route && <><path className="kit-track-start" d="M0-3.6V3.6M2.6-1.8L4.8 0L2.6 1.8" transform={`translate(${shape.start.join(" ")}) rotate(${shape.turn})`}/>
      {[1.5, 1.3, 1.1, .9].map(r => <circle key={r} className="kit-track-run" r={r} style={{ offsetPath: `path("${shape.path}")` }}/>)}</>}</svg>;
}
