// A line through a few points, drawn the same way by all three frameworks.
export type TrackPoint = readonly [x: number, y: number];
export type TrackShape = { box: string; path: string; /** Where it starts and which way it goes, in degrees. */ start: TrackPoint; turn: number; size: number };

const short = (value: number) => +value.toFixed(1);
/** A soft line (centripetal enough for a road: a third of the way to the neighbours) that fits into a box with room for its bed. */
export function trackShape(points: readonly TrackPoint[], closed = false, straight = false): TrackShape {
  if (!points.length) return { box: "0 0 100 100", path: "", start: [50, 50], turn: 0, size: 100 };
  const xs = points.map(point => point[0]), ys = points.map(point => point[1]), left = Math.min(...xs), top = Math.min(...ys);
  const wide = Math.max(...xs) - left, high = Math.max(...ys) - top, scale = 100 / (Math.max(wide, high) || 1), edge = 9;
  const all = points.map(([x, y]): TrackPoint => [short((x - left) * scale + edge), short((y - top) * scale + edge)]), n = all.length;
  const at = (i: number) => closed ? all[(i + n) % n]! : all[Math.max(0, Math.min(n - 1, i))]!, last = closed ? n : n - 1;
  let path = "M" + all[0]!.join(" ");
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    // No handle is longer than a third of its own piece, or a long straight would swing out before a short bend.
    const piece = Math.hypot(c[0] - b[0], c[1] - b[1]) / 3, hand = (from: TrackPoint, to: TrackPoint, end: TrackPoint, way: 1 | -1) => { const x = to[0] - from[0], y = to[1] - from[1], long = Math.hypot(x, y) || 1, k = Math.min(piece, long / 6) / long * way; return `${short(end[0] + x * k)} ${short(end[1] + y * k)}`; };
    path += straight ? `L${c.join(" ")}` : `C${hand(a, c, b, 1)} ${hand(b, d, c, -1)} ${c.join(" ")}`;
  }
  const from = straight || !closed ? all[0]! : at(-1), to = at(1);
  return { box: `0 0 ${short(wide * scale + edge * 2)} ${short(high * scale + edge * 2)}`, path: closed ? path + "Z" : path, start: all[0]!, turn: short(Math.atan2(to[1] - from[1], to[0] - from[0]) * 180 / Math.PI), size: 100 };
}
