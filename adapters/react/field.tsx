/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useId, type AriaAttributes } from "react";
import { KitButton } from "./button";
import { CloseIcon } from "./icons";
import { cls, css, has, part, type Native, type Part, type Slot } from "./presentation";
import type { Tone } from "./values";
import "../../src/field.css";

type Decoration = { icon?: Slot; suffix?: Slot; children?: Slot };
function inside({ icon, children, suffix }: Decoration) {
  return <>{has(icon) && <span className="kit-field-icon" aria-hidden="true">{icon}</span>}{children}
    {has(suffix) && <span className="kit-field-suffix">{suffix}</span>}</>;
}
export function Field({ label, hint, tone, bare, htmlFor, icon, suffix, children, parts, ...rest }: Part<HTMLElement> & Decoration & {
  label: Slot; hint?: Slot; tone?: Tone | undefined; bare?: boolean | undefined; htmlFor?: string | undefined;
  parts?: { label?: Part<HTMLElement> | undefined; box?: Part<HTMLSpanElement> | undefined; hint?: Part<HTMLSpanElement> | undefined } | undefined;
}) {
  const Tag = htmlFor ? "div" : "label";
  const labelProps = part("kit-field-label", parts?.label);
  return <Tag {...part("kit-field", rest) as Part<HTMLLabelElement & HTMLDivElement>} data-bare={bare || undefined}>
    {htmlFor ? <label {...labelProps as Part<HTMLLabelElement>} htmlFor={htmlFor}>{label}</label> : <span {...labelProps}>{label}</span>}
    <span {...part("kit-field-box", parts?.box)}>{inside({ icon, suffix, children })}</span>
    {has(hint) && <span {...part("kit-field-hint", parts?.hint)} data-tone={tone}>{hint}</span>}
  </Tag>;
}
export function InputGroup({ icon, suffix, children, ...rest }: Part<HTMLDivElement> & Decoration) {
  return <div role="group" {...part("kit-field-box", rest)}>{inside({ icon, suffix, children })}</div>;
}

export type FieldParts = {
  root?: Part<HTMLDivElement> | undefined; label?: Part<HTMLLabelElement> | undefined; box?: Part<HTMLDivElement> | undefined; hint?: Part<HTMLSpanElement> | undefined; error?: Part<HTMLSpanElement> | undefined;
};
export type CommonField = {
  label: Slot; hint?: Slot; error?: Slot; icon?: Slot; suffix?: Slot; rootClass?: string | undefined; parts?: FieldParts | undefined; id?: string | undefined;
  "aria-describedby"?: string | undefined; "aria-invalid"?: AriaAttributes["aria-invalid"];
};
export type ControlState = { id: string; "aria-describedby"?: string | undefined; "aria-invalid"?: CommonField["aria-invalid"] };
export function splitField<T extends CommonField>({ label, hint, error, icon, suffix, id, rootClass, parts, "aria-describedby": described, "aria-invalid": invalid, ...rest }: T) {
  return [{ label, hint, error, icon, suffix, id, rootClass, parts, "aria-describedby": described, "aria-invalid": invalid }, rest] as const;
}
export function FormField({ id: custom, hint, error, label, icon, suffix, rootClass, parts, children, ...props }: CommonField & { children: (control: ControlState) => Slot }) {
  const generated = useId(), id = custom ?? "kit-input-" + generated;
  const hintId = parts?.hint?.id ?? id + "-hint", errorId = parts?.error?.id ?? id + "-error";
  const described = new Set(props["aria-describedby"]?.trim().split(/\s+/).filter(Boolean));
  if (has(hint)) described.add(hintId);
  if (has(error)) described.add(errorId);
  const control = children({ id, "aria-describedby": [...described].join(" ") || undefined, "aria-invalid": has(error) || props["aria-invalid"] });
  return <div {...part(cls("kit-field", rootClass), parts?.root)}>
    <label {...part("kit-field-label", parts?.label)} htmlFor={id}>{label}</label>
    <div {...part("kit-field-box", parts?.box)}>{inside({ icon, suffix, children: control })}</div>
    {has(hint) && <span {...part("kit-field-hint", parts?.hint)} id={hintId}>{hint}</span>}
    {has(error) && <span {...part("kit-field-hint", parts?.error)} id={errorId} data-tone="down">{error}</span>}
  </div>;
}
export type TextFieldProps = Omit<Native<"input">, "type" | "children"> & CommonField & {
  type?: "text" | "search" | "email" | "tel" | "url" | "password" | "number" | "date" | "time" | "datetime-local" | "month" | undefined;
};
export function TextField(props: TextFieldProps) {
  const [field, { type = "text", ...rest }] = splitField(props);
  return <FormField {...field}>{state => <input type={type} {...rest} {...state}/>}</FormField>;
}
export type TextAreaFieldProps = Native<"textarea"> & CommonField & { grow?: boolean | undefined };
export function TextAreaField(props: TextAreaFieldProps) {
  const [field, { grow, ...rest }] = splitField(props);
  return <FormField {...field}>{state => <textarea {...rest} {...state} data-grow={grow || undefined}/>}</FormField>;
}
export type SelectFieldProps = Native<"select"> & CommonField;
export function SelectField(props: SelectFieldProps) {
  const [field, rest] = splitField(props);
  return <FormField {...field}>{state => <select {...rest} {...state}/>}</FormField>;
}
export function Slider({ label, value, min, max, step = 1, text, onInput, inputProps, labelProps, outputProps, ...rest }: Omit<Part<HTMLLabelElement>, "onInput" | "children"> & {
  label: string; value: number; min: number; max: number; step?: number | undefined; text?: string | undefined; onInput: (value: number) => void;
  inputProps?: Omit<Native<"input">, "type" | "value" | "min" | "max" | "step" | "onInput"> | undefined;
  labelProps?: Part<HTMLSpanElement> | undefined; outputProps?: Native<"output"> | undefined;
}) {
  const at = (max > min ? (value - min) / (max - min) * 100 : 0) + "%";
  return <label {...part("kit-slider", rest)}><span {...labelProps}>{label}</span><output aria-hidden="true" {...outputProps}>{text ?? value}</output>
    <input {...inputProps} type="range" aria-label={inputProps?.["aria-label"] ?? label} min={min} max={max} step={step} value={value}
      aria-valuetext={text} style={css(inputProps?.style, { "--at": at })} onChange={event => {
        inputProps?.onChange?.(event);
        if (!event.defaultPrevented) onInput(event.currentTarget.valueAsNumber);
      }}/></label>;
}
export function CodeField(props: Omit<Native<"input">, "onInput" | "value" | "maxLength" | "children"> & CommonField & {
  length?: number | undefined; value: string; onInput: (value: string) => void; onComplete?: ((value: string) => void) | undefined; letters?: boolean | undefined;
}) {
  const [field, { length = 6, value, onInput, onComplete, letters, onChange, ...rest }] = splitField(props);
  const chars = Array.from(value);
  return <FormField {...field} rootClass={cls("kit-code", field.rootClass)}>{state => <>
    <input inputMode={letters ? "text" : "numeric"} autoComplete="one-time-code" {...rest} {...state} value={value} onChange={event => {
      onChange?.(event);
      if (event.defaultPrevented) return;
      const clean = Array.from(event.currentTarget.value.replace(letters ? /[^\p{L}\p{N}]/gu : /\D/g, "")).slice(0, length);
      onInput(clean.join(""));
      if (clean.length === length) onComplete?.(clean.join(""));
    }}/>
    <span className="kit-code-boxes" aria-hidden="true">{Array.from({ length }, (_, index) => <i key={index} data-at={index === Math.min(chars.length, length - 1) || undefined}>{chars[index]}</i>)}</span>
  </>}</FormField>;
}

export type ClearProps = { onClear?: (() => void) | undefined; clearLabel?: string | undefined };
export function ControlActions({ onClear, clearLabel, filled, disabled, required, focus }: ClearProps & {
  filled: boolean; disabled?: boolean | undefined; required?: boolean | undefined; focus: () => void;
}) {
  if (disabled) return null;
  if (onClear && filled) return <KitButton look="icon" className="kit-field-clear" aria-label={clearLabel ?? "Clear"} onClick={() => { onClear(); focus(); }}><CloseIcon/></KitButton>;
  return required && !filled ? <input className="kit-must" required tabIndex={-1} aria-hidden="true" onFocus={focus}/> : null;
}
