// Colours of ColorField, the same in all three frameworks. Hue, saturation and brightness are kept while picking, so that
// grey does not forget its hue.
export type Hsva = { h: number; s: number; v: number; a: number };
export const colorWords = { pick: "Pick a colour", picker: "Colour", area: "Saturation and brightness", saturation: "Saturation", brightness: "Brightness", hue: "Hue", opacity: "Opacity" };
export type ColorLabels = Partial<typeof colorWords>;

const limit = (value: number, max: number) => Math.min(max, Math.max(0, value));
function hsvOf(r: number, g: number, b: number, a: number): Hsva {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max ? d / max * 100 : 0, v: max / 255 * 100, a };
}
function rgbOf({ h, s, v }: Hsva) {
  const part = (n: number) => { const k = (n + h / 60) % 6; return Math.round(v * 2.55 * (1 - s / 100 * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return [part(5), part(3), part(1)] as const;
}
const two = (value: number) => Math.round(value).toString(16).padStart(2, "0");
/** #rrggbb, with two more digits only when it lets something through. */
export function hexOf(color: Hsva, alpha = true) { return "#" + rgbOf(color).map(two).join("") + (alpha && color.a < 1 ? two(color.a * 255) : ""); }

/** Hex (with or without #), rgb(), hsl() and "transparent". */
function parse(text: string): Hsva | undefined {
  const value = text.trim().toLowerCase();
  if (value === "transparent") return { h: 0, s: 0, v: 0, a: 0 };
  const hex = /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.exec(value)?.[1];
  if (hex) {
    const full = hex.length < 6 ? [...hex].map(c => c + c).join("") : hex, at = (i: number) => parseInt(full.slice(i, i + 2), 16);
    return hsvOf(at(0), at(2), at(4), full.length === 8 ? at(6) / 255 : 1);
  }
  const [, kind, inside = ""] = /^(rgb|hsl)a?\((.*)\)$/.exec(value) ?? [], parts = inside.split(/[\s,/]+/).filter(Boolean);
  if (!kind || parts.length < 3 || parts.length > 4 || !parts.every(part => /^-?(\d+\.?\d*|\.\d+)(%|deg)?$/.test(part))) return undefined;
  const read = (i: number, of: number) => { const part = parts[i]!; return limit(parseFloat(part) * (part.endsWith("%") ? of / 100 : 1), of); };
  const a = parts.length === 4 ? read(3, 1) : 1;
  if (kind === "rgb") return hsvOf(read(0, 255), read(1, 255), read(2, 255), a);
  const h = ((parseFloat(parts[0]!) % 360) + 360) % 360, s = read(1, 100) / 100, l = read(2, 100) / 100, v = l + s * Math.min(l, 1 - l);
  return { h, s: v ? 200 * (1 - l / v) : 0, v: v * 100, a };
}
let canvas: CanvasRenderingContext2D | null | undefined;
/** Any colour of CSS: names and the rest are left to the browser, where there is one. */
export function readColor(text: string): Hsva | undefined {
  const own = parse(text);
  if (own || typeof document === "undefined" || !text.trim()) return own;
  canvas ??= document.createElement("canvas").getContext("2d");
  if (!canvas) return undefined;
  // What the browser does not know leaves the style as it was, so two starts give two answers.
  const ask = (start: string) => { canvas!.fillStyle = start; canvas!.fillStyle = text.trim(); return String(canvas!.fillStyle); };
  const first = ask("#000000");
  return first === ask("#ffffff") ? parse(first) : undefined;
}
/** What was typed, ready to keep: as written, with the # that was left out. Undefined when it is no colour. */
export function typedColor(text: string) {
  const value = text.trim();
  if (!value) return "";
  return readColor(value) ? /^([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value) ? "#" + value : value : undefined;
}
/** A place in the area: right is more saturated, up is brighter. */
export const areaAt = (color: Hsva, x: number, y: number, box: { left: number; top: number; width: number; height: number }): Hsva =>
  ({ ...color, s: limit((x - box.left) / (box.width || 1) * 100, 100), v: limit(100 - (y - box.top) / (box.height || 1) * 100, 100) });
export function areaKey(color: Hsva, key: string, big: boolean): Hsva | undefined {
  const by = big ? 10 : 1, s = { ArrowRight: by, ArrowLeft: -by, Home: -100, End: 100 }[key], v = { ArrowUp: by, ArrowDown: -by, PageUp: 10, PageDown: -10 }[key];
  return s === undefined && v === undefined ? undefined : { ...color, s: limit(color.s + (s ?? 0), 100), v: limit(color.v + (v ?? 0), 100) };
}
