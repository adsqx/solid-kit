// Two ends of RangeSlider: they never cross, and a press on the line moves the nearer one.
export type Range = readonly [number, number];
export function moveEnd(value: Range, end: 0 | 1, to: number): [number, number] {
  return end === 0 ? [Math.min(to, value[1]), value[1]] : [value[0], Math.max(to, value[0])];
}
export function nearest(value: Range, to: number): 0 | 1 { return to - value[0] < value[1] - to || (value[0] === value[1] && to < value[0]) ? 0 : 1; }
/** Where in the range a press at `x` of a line is, rounded to a step. */
export function valueAt(x: number, box: { left: number; width: number }, min: number, max: number, step: number, rtl: boolean) {
  const share = Math.min(1, Math.max(0, (x - box.left) / (box.width || 1))), raw = min + (rtl ? 1 - share : share) * (max - min);
  const digits = Math.max(0, ...[step, min].map(n => (String(n).split(".")[1] ?? "").length));
  return Math.min(max, Math.max(min, Number((min + Math.round((raw - min) / step) * step).toFixed(digits))));
}
export const percent = (value: number, min: number, max: number) => max > min ? Math.min(100, Math.max(0, (value - min) / (max - min) * 100)) : 0;
