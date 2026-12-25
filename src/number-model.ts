// What NumberField does with numbers, the same in all three frameworks.
const decimals = (value: number) => { const [, fraction = "", exponent = "0"] = /^-?\d+(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(String(value)) ?? []; return Math.max(0, fraction.length - Number(exponent)); };
export const within = (value: number, min = -Infinity, max = Infinity) => Math.min(max, Math.max(min, value));

/** `count` steps away, without the leftovers of binary fractions. From nothing it starts at 0 or the nearest limit. */
export function nudge(value: number | null, count: number, step: number, min?: number, max?: number) {
  const from = value ?? within(0, min, max), digits = Math.min(12, Math.max(decimals(from), decimals(Number(step.toPrecision(12)))));
  return within(Number((from + count * step).toFixed(digits)), min, max);
}
/** Shift makes a step ten times longer, Alt ten times shorter. */
export const factor = (event: { shiftKey: boolean; altKey: boolean }) => event.shiftKey ? 10 : event.altKey ? 0.1 : 1;

/** What was typed: a number, "" for none, and maybe one of the units after it. Undefined when it is neither. */
export function parseNumber(text: string, units: readonly string[] = []): { value: number | null; unit?: string | undefined } | undefined {
  const typed = text.trim().replace(",", ".").replace(/^−/, "-");
  if (!typed) return { value: null };
  const [, number, suffix] = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(\D*)$/i.exec(typed) ?? [];
  if (number === undefined || !Number.isFinite(Number(number))) return undefined;
  const unit = suffix ? units.find(unit => unit.toLowerCase() === suffix.toLowerCase()) : undefined;
  return suffix && unit === undefined ? undefined : { value: Number(number), unit };
}
/** The step a key asks for: a count of steps, or an end of the range. */
export function numberKey(key: string, min?: number, max?: number): { steps: number } | { to: number } | undefined {
  const steps = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[key];
  if (steps) return { steps };
  const to = key === "Home" ? min : key === "End" ? max : undefined;
  return to === undefined ? undefined : { to };
}
