// What the line charts of Solid, React and Angular share.
export type ChartPoint = { time: number; value: number };
type Scale = (value: number) => number;
/** More points than the line has pixels: of each pixel's points keep the lowest and the highest, so no peak is lost. */
export function thin(rows: readonly ChartPoint[], pixels: number): readonly ChartPoint[] {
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
export const pathOf = (rows: readonly ChartPoint[], pixels: number, x: Scale, y: Scale) => thin(rows, pixels).map((p, i) => (i ? "L" : "M") + x(p.time).toFixed(1) + " " + y(p.value).toFixed(1)).join("");
/** The lowest and the highest value of what is drawn. */
export function bounds(lines: readonly (readonly ChartPoint[])[], base?: number): [number, number] {
  let low = base ?? Infinity, high = base ?? -Infinity;
  for (const rows of lines) for (const { value } of rows) { if (value < low) low = value; if (value > high) high = value; }
  return [low, high];
}
/** The point at a part of the way, 0 to 1, of a period that has its own start and end. */
export function pointAt(rows: readonly ChartPoint[], part: number): ChartPoint | undefined {
  if (!rows.length) return;
  const time = rows[0]!.time + part * (rows.at(-1)!.time - rows[0]!.time);
  let low = 0, high = rows.length - 1;
  while (high - low > 1) { const middle = low + high >> 1; if (rows[middle]!.time < time) low = middle; else high = middle; }
  return time - rows[low]!.time <= rows[high]!.time - time ? rows[low] : rows[high];
}
/** Another period over the same width: its start and its end are where those of the line are. */
export const over = (rows: readonly ChartPoint[], width: number): Scale => { const from = rows[0]?.time ?? 0, span = Math.max(1, (rows.at(-1)?.time ?? 0) - from); return time => (time - from) / span * width; };
