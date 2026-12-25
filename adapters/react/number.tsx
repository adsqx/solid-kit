/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useRef, useState, type PointerEvent } from "react";
import { KitButton } from "./button";
import { FormField, splitField, type CommonField } from "./field";
import { has, type Native } from "./presentation";
import { factor, nudge, numberKey, parseNumber, within } from "../../src/number-model";
import "../../src/number.css";

export type NumberFieldProps = Omit<Native<"input">, "type" | "value" | "min" | "max" | "step" | "children"> & CommonField & {
  value: number | null; onValueChange: (value: number | null) => void;
  /** Once a change is over: typing, a key, a button or the end of a drag. One step of undo. */ onValueCommit?: ((value: number | null) => void) | undefined;
  min?: number | undefined; max?: number | undefined; step?: number | undefined;
  /** Shown after the number. With `units` there is a choice, and typing "12%" changes it too. */ unit?: string | undefined;
  units?: readonly string[] | undefined; onUnitChange?: ((unit: string) => void) | undefined; unitLabel?: string | undefined;
  /** Buttons that step down and up. */ steppers?: boolean | undefined; decreaseLabel?: string | undefined; increaseLabel?: string | undefined;
  /** False: dragging the name does nothing. */ scrub?: boolean | undefined;
};
export function NumberField(props: NumberFieldProps) {
  const [field, { value, onValueChange, onValueCommit, min, max, step = 1, unit, units, onUnitChange, unitLabel = "Unit", steppers, decreaseLabel = "Decrease", increaseLabel = "Increase", scrub, onKeyDown, onChange, onBlur, ...rest }] = splitField(props);
  const [draft, setDraft] = useState<string>(), locked = !!(rest.disabled || rest.readOnly), scrubs = scrub !== false && !locked;
  const drag = useRef<{ x: number; value: number | null; moved: boolean } | undefined>(undefined);
  // Two events can come before the next render, so the newest value is kept here.
  const current = useRef(value);
  current.current = value;
  const say = (next: number | null) => { if (next !== current.current) { current.current = next; onValueChange(next); } return next; };
  /** Takes what was typed, if it is a number, and drops it. */
  const take = () => {
    if (draft === undefined) return current.current;
    setDraft(undefined);
    const parsed = parseNumber(draft, units ?? (unit ? [unit] : []));
    if (!parsed) return current.current;
    if (parsed.unit && parsed.unit !== unit) onUnitChange?.(parsed.unit);
    return say(parsed.value === null ? null : within(parsed.value, min, max));
  };
  const commit = () => { if (draft === undefined) return; const next = take(); onValueCommit?.(next); };
  const by = (count: number, size: number) => { const next = say(nudge(take(), count, size, min, max)); onValueCommit?.(next); };
  const press = (event: PointerEvent) => {
    const handle = (event.target as Element).closest(".kit-field-label,.kit-field-icon");
    if (!handle || event.button || !scrubs) return;
    event.preventDefault();  // no selection of text under the drag
    handle.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, value: take(), moved: false };
  };
  const move = (event: PointerEvent) => {
    const now = drag.current;
    if (!now) return;
    const distance = Math.trunc(event.clientX - now.x);
    if (!distance || !now.moved && Math.abs(distance) < 3) return;
    now.moved = true; now.x += distance;
    const next = nudge(now.value, distance, step * factor(event), min, max);
    if (next !== now.value) onValueChange(next);
    now.value = next;
  };
  const release = () => { if (drag.current?.moved) onValueCommit?.(drag.current.value); drag.current = undefined; };
  const stepper = (direction: 1 | -1, label: string) => <KitButton look="icon" tabIndex={-1} aria-label={label} disabled={locked || value !== null && (direction > 0 ? value >= (max ?? Infinity) : value <= (min ?? -Infinity))}
    onClick={event => by(direction, step * factor(event))}>{direction > 0 ? "+" : "−"}</KitButton>;
  const many = (units?.length ?? 0) > 1;
  return <div className="kit-number" data-scrub={scrubs || undefined} onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={release}>
    <FormField {...field} suffix={has(field.suffix) || unit || many || steppers ? <>{field.suffix}
      {many ? <select className="kit-number-unit" aria-label={unitLabel} disabled={locked} value={unit} onChange={event => onUnitChange?.(event.currentTarget.value)}>{units!.map(unit => <option key={unit} value={unit}>{unit}</option>)}</select> : unit}
      {steppers && <span className="kit-number-steps">{stepper(-1, decreaseLabel)}{stepper(1, increaseLabel)}</span>}</> : undefined}>{state =>
      <input inputMode={min !== undefined && min >= 0 ? "decimal" : "text"} autoComplete="off" {...rest} {...state} type="text" role="spinbutton"
        aria-valuenow={value ?? undefined} aria-valuemin={min} aria-valuemax={max} aria-valuetext={value === null ? undefined : value + (unit ?? "")}
        value={draft ?? (value === null || !Number.isFinite(value) ? "" : String(value))}
        onChange={event => { onChange?.(event); setDraft(event.currentTarget.value); }} onBlur={event => { onBlur?.(event); commit(); }}
        onKeyDown={event => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey) return;
          if (event.key === "Enter") commit();
          else if (event.key === "Escape" && draft !== undefined) { event.preventDefault(); event.stopPropagation(); setDraft(undefined); }
          else {
            const asked = numberKey(event.key, min, max);
            if (!asked || locked) return;
            event.preventDefault();
            if ("to" in asked) { take(); const next = say(asked.to); onValueCommit?.(next); } else by(asked.steps, step * factor(event));
          }
        }}/>}</FormField>
  </div>;
}
