// A number with an optional unit: typed, stepped with the keys or buttons, or dragged by its name.
import { For, Show, createSignal, settle, splitProps, type JSX } from "#solid";
import { KitButton } from "./button";
import { FormField, fieldProps, type CommonField } from "./field";
import { factor, nudge, numberKey, parseNumber, within } from "./number-model";
import { give, invoke } from "./presentation";
import "./number.css";

export type NumberFieldProps = Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "min" | "max" | "step" | "children"> & CommonField & {
  value: number | null; onValueChange: (value: number | null) => void;
  /** Once a change is over: typing, a key, a button or the end of a drag. One step of undo. */ onValueCommit?: ((value: number | null) => void) | undefined;
  min?: number | undefined; max?: number | undefined; step?: number | undefined;
  /** Shown after the number. With `units` there is a choice, and typing "12%" changes it too. */ unit?: string | undefined;
  units?: readonly string[] | undefined; onUnitChange?: ((unit: string) => void) | undefined; unitLabel?: string | undefined;
  /** Buttons that step down and up. */ steppers?: boolean | undefined; decreaseLabel?: string | undefined; increaseLabel?: string | undefined;
  /** False: dragging the name does nothing. */ scrub?: boolean | undefined;
};
export function NumberField(props: NumberFieldProps) {
  const [field, own, rest] = splitProps(props, fieldProps, ["value", "onValueChange", "onValueCommit", "min", "max", "step", "unit", "units", "onUnitChange", "unitLabel", "steppers", "decreaseLabel", "increaseLabel", "scrub", "onKeyDown", "onInput", "onBlur", "ref"]);
  const [draft, setDraft] = createSignal<string>();
  const step = () => own.step ?? 1, locked = () => !!(rest.disabled || rest.readonly || (rest as { readOnly?: boolean }).readOnly), scrubs = () => own.scrub !== false && !locked();
  const text = () => draft() ?? (own.value === null || !Number.isFinite(own.value) ? "" : String(own.value));
  let input!: HTMLInputElement, drag: { x: number; value: number | null; moved: boolean } | undefined;
  const say = (value: number | null) => { if (value !== own.value) { own.onValueChange(value); settle(); } return value; };
  /** Takes what was typed, if it is a number, and drops it. */
  const take = () => {
    const typed = draft();
    if (typed === undefined) return own.value;
    setDraft(undefined);
    const parsed = parseNumber(typed, own.units ?? (own.unit ? [own.unit] : []));
    if (!parsed) return own.value;
    if (parsed.unit && parsed.unit !== own.unit) own.onUnitChange?.(parsed.unit);
    return say(parsed.value === null ? null : within(parsed.value, own.min, own.max));
  };
  const commit = () => { if (draft() === undefined) return; const value = take(); own.onValueCommit?.(value); };
  const by = (count: number, size = step()) => { const value = say(nudge(take(), count, size, own.min, own.max)); own.onValueCommit?.(value); };
  const press = (event: PointerEvent) => {
    const handle = (event.target as Element).closest(".kit-field-label,.kit-field-icon");
    if (!handle || event.button || !scrubs()) return;
    event.preventDefault();  // no selection of text under the drag
    handle.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, value: take(), moved: false };
  };
  const move = (event: PointerEvent) => {
    if (!drag) return;
    const distance = Math.trunc(event.clientX - drag.x);
    if (!distance || !drag.moved && Math.abs(distance) < 3) return;
    drag.moved = true; drag.x += distance;
    drag.value = say(nudge(drag.value, distance, step() * factor(event), own.min, own.max));
  };
  const release = () => { if (drag?.moved) own.onValueCommit?.(drag.value); drag = undefined; };
  const stepper = (direction: 1 | -1, label: string) => <KitButton look="icon" tabindex="-1" aria-label={label} disabled={locked() || (direction > 0 ? own.value !== null && own.value >= (own.max ?? Infinity) : own.value !== null && own.value <= (own.min ?? -Infinity))}
    onClick={event => by(direction, step() * factor(event))}>{direction > 0 ? "+" : "−"}</KitButton>;
  return <div class="kit-number" data-scrub={scrubs() || undefined} onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={release}>
    <FormField {...field} suffix={field.suffix !== undefined || own.unit || own.units?.length || own.steppers ? <>{field.suffix}
      <Show when={(own.units?.length ?? 0) > 1} fallback={own.unit}><select class="kit-number-unit" aria-label={own.unitLabel ?? "Unit"} disabled={locked()} value={own.unit} onChange={event => own.onUnitChange?.(event.currentTarget.value)}>
        <For each={own.units}>{unit => <option value={unit} selected={unit === own.unit}>{unit}</option>}</For></select></Show>
      <Show when={own.steppers}><span class="kit-number-steps">{stepper(-1, own.decreaseLabel ?? "Decrease")}{stepper(1, own.increaseLabel ?? "Increase")}</span></Show></> : undefined}>{state =>
      <input inputmode={own.min !== undefined && own.min >= 0 ? "decimal" : "text"} autocomplete="off" {...rest} {...state} type="text" role="spinbutton"
        aria-valuenow={own.value ?? undefined} aria-valuemin={own.min} aria-valuemax={own.max} aria-valuetext={own.value === null ? undefined : own.value + (own.unit ?? "")}
        value={text()} ref={element => { input = element; give(own.ref, element); }}
        onInput={event => { invoke(own.onInput as JSX.EventHandlerUnion<HTMLInputElement, InputEvent>, event); setDraft(input.value); }} onBlur={event => { invoke(own.onBlur as JSX.EventHandlerUnion<HTMLInputElement, FocusEvent>, event); commit(); }}
        onKeyDown={event => {
          invoke(own.onKeyDown as JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent>, event);
          if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey) return;
          if (event.key === "Enter") commit();
          else if (event.key === "Escape" && draft() !== undefined) { event.preventDefault(); event.stopPropagation(); setDraft(undefined); }
          else {
            const asked = numberKey(event.key, own.min, own.max);
            if (!asked || locked()) return;
            event.preventDefault();
            if ("to" in asked) { take(); const value = say(asked.to); own.onValueCommit?.(value); } else by(asked.steps, step() * factor(event));
          }
        }}/>}</FormField>
  </div>;
}
