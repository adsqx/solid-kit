// Fields: one frame (label, box, hint, error) around any control, native or your own.
import { Show, children, createMemo, createUniqueId, splitProps, type JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import { cls, fixed, has, once, part, root, slot, styleWith, type Part, type Slot } from "./presentation";
import type { Tone } from "./values";
import "./field.css";

const Inside = (props: { icon?: Slot; suffix?: Slot; children: Slot }) => <>
  {slot(props, "icon", icon => <span class="kit-field-icon" aria-hidden="true">{icon()}</span>)}{props.children}
  {slot(props, "suffix", suffix => <span class="kit-field-suffix">{suffix()}</span>)}</>;

/** Label + control + hint. The control is a slot, so any input, select or custom widget fits.
 * `for`: the control has this id, so its name is the label alone (use it when a button sits inside).
 * `bare`: the label stays for screen readers only. */
export function Field(props: Omit<Part<HTMLElement>, "for"> & { label: Slot; hint?: Slot; tone?: Tone | undefined; icon?: Slot; suffix?: Slot; bare?: boolean | undefined; for?: string | undefined; parts?: { label?: Part<HTMLElement> | undefined; box?: Part<HTMLSpanElement> | undefined; hint?: Part<HTMLSpanElement> | undefined } | undefined }) {
  const [own, rest] = splitProps(props, ["label", "hint", "tone", "icon", "suffix", "bare", "for", "children", "parts"]);
  const attrs = root("kit-field", rest), label = part("kit-field-label", own, "label"), box = part("kit-field-box", own, "box");
  return <Dynamic component={(own.for ? "div" : "label") as "div"} {...attrs as Part<HTMLDivElement>} data-bare={own.bare || undefined}>
    <Dynamic component={own.for ? "label" : "span"} {...label} for={own.for}>{own.label}</Dynamic>
    <span {...box}><Inside {...own}>{own.children}</Inside></span>
    {slot(own, "hint", hint => { const attrs = part("kit-field-hint", own, "hint"); return <span {...attrs} data-tone={own.tone}>{hint()}</span>; })}
  </Dynamic>;
}
/** The box of a field alone, for an input with things around it: a search row, a chat line. */
export function InputGroup(props: Part<HTMLDivElement> & { icon?: Slot; suffix?: Slot }) {
  const [own, rest] = splitProps(props, ["icon", "suffix", "children"]), attrs = root("kit-field-box", rest);
  return <div role="group" {...attrs}><Inside {...own}>{own.children}</Inside></div>;
}

export type FieldParts = {
  root?: Part<HTMLDivElement> | undefined; label?: Part<HTMLLabelElement> | undefined; box?: Part<HTMLDivElement> | undefined; hint?: Part<HTMLSpanElement> | undefined; error?: Part<HTMLSpanElement> | undefined;
};
export type CommonField = {
  label: Slot; hint?: Slot; error?: Slot; icon?: Slot; suffix?: Slot; rootClass?: string | undefined; parts?: FieldParts | undefined; id?: string | undefined;
  "aria-describedby"?: string | undefined; "aria-invalid"?: JSX.InputHTMLAttributes<HTMLInputElement>["aria-invalid"];
};
export type ControlState = { id: string; "aria-describedby"?: string | undefined; "aria-invalid"?: CommonField["aria-invalid"] };
export const fieldProps = ["label", "hint", "error", "icon", "suffix", "id", "rootClass", "parts", "aria-describedby", "aria-invalid"] as const;

/** Shared label/description/validation wiring. Render one control with the supplied native attrs. */
export function FormField(props: CommonField & { children: (control: ControlState) => Slot }) {
  const generated = createUniqueId(), id = () => props.id ?? "kit-input-" + generated;
  const full = (key: "hint" | "error") => fixed(props, key) ? once(props, key) : children(() => props[key]);
  const hint = full("hint"), error = full("error"), hinted = createMemo(() => has(hint())), wrong = createMemo(() => has(error()));
  const control: ControlState = {
    get id() { return id(); },
    get "aria-describedby"() { return [...new Set([...props["aria-describedby"]?.trim().split(/\s+/) ?? [], hinted() && id() + "-hint", wrong() && id() + "-error"])].filter(Boolean).join(" ") || undefined; },
    get "aria-invalid"() { return wrong() ? true : props["aria-invalid"]; },
  };
  const frame = part("", props, "root"), label = part("kit-field-label", props, "label"), box = part("kit-field-box", props, "box"), note = part("kit-field-hint", props, "hint"), bad = part("kit-field-hint", props, "error");
  return <div {...frame} class={cls(cls("kit-field", frame.class), props.rootClass)}>
    <label {...label} for={id()}>{props.label}</label>
    <div {...box}><Inside {...props}>{props.children(control)}</Inside></div>
    <Show when={hinted()}><span {...note} id={id() + "-hint"}>{hint()}</span></Show>
    <Show when={wrong()}><span {...bad} id={id() + "-error"} data-tone="down">{error()}</span></Show>
  </div>;
}

export type TextFieldProps = Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & CommonField & {
  type?: "text" | "search" | "email" | "tel" | "url" | "password" | "number" | "date" | "time" | "datetime-local" | "month" | undefined;
};
export function TextField(props: TextFieldProps) {
  const [field, input] = splitProps(props, fieldProps);
  return <FormField {...field}>{control => <input type="text" {...input} {...control}/>}</FormField>;
}
export type TextAreaFieldProps = JSX.TextareaHTMLAttributes<HTMLTextAreaElement> & CommonField & { /** The box grows with the text. */ grow?: boolean | undefined };
export function TextAreaField(props: TextAreaFieldProps) {
  const [field, own, input] = splitProps(props, fieldProps, ["grow"]);
  return <FormField {...field}>{control => <textarea data-grow={own.grow || undefined} {...input} {...control}/>}</FormField>;
}
export type SelectFieldProps = JSX.SelectHTMLAttributes<HTMLSelectElement> & CommonField;
export function SelectField(props: SelectFieldProps) {
  const [field, input] = splitProps(props, fieldProps);
  return <FormField {...field}>{control => <select {...input} {...control}/>}</FormField>;
}

/** A number picked by dragging. `text` says the value in words when a bare number is not enough. */
export function Slider(props: Omit<Part<HTMLLabelElement>, "onInput" | "children"> & {
  label: string; value: number; min: number; max: number; step?: number | undefined; text?: string | undefined; onInput: (value: number) => void;
  inputProps?: Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "min" | "max" | "step" | "onInput"> | undefined;
  labelProps?: Part<HTMLSpanElement> | undefined; outputProps?: JSX.OutputHTMLAttributes<HTMLOutputElement> | undefined;
}) {
  const [own, rest] = splitProps(props, ["label", "value", "min", "max", "step", "text", "onInput", "inputProps", "labelProps", "outputProps"]), attrs = root("kit-slider", rest);
  const at = () => (own.max > own.min ? (own.value - own.min) / (own.max - own.min) * 100 : 0) + "%";
  return <label {...attrs}><span {...own.labelProps}>{own.label}</span><output {...own.outputProps}>{own.text ?? own.value}</output>
    <input {...own.inputProps} type="range" aria-label={own.inputProps?.["aria-label"] ?? own.label} min={own.min} max={own.max} step={own.step ?? 1}
      value={own.value} aria-valuetext={own.text} style={styleWith(own.inputProps?.style, "--at", at())}
      onInput={event => own.onInput(event.currentTarget.valueAsNumber)}/></label>;
}

/** A code from a message, one box for each sign. It is one native input under the boxes, so pasting, the phone's
 * suggestion and a password manager work. */
export function CodeField(props: Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "onInput" | "value" | "maxLength" | "children"> & CommonField & {
  length?: number | undefined; value: string; onInput: (value: string) => void; onComplete?: ((value: string) => void) | undefined; letters?: boolean | undefined;
}) {
  const [field, own, input] = splitProps(props, fieldProps, ["length", "value", "onInput", "onComplete", "letters"]), size = () => own.length ?? 6;
  return <FormField {...field} rootClass={cls("kit-code", field.rootClass)}>{control => <>
    <input inputmode={own.letters ? "text" : "numeric"} autocomplete="one-time-code" {...input} {...control} maxLength={size()} value={own.value} onInput={event => {
      const clean = event.currentTarget.value.replace(own.letters ? /[^\p{L}\p{N}]/gu : /\D/g, "").slice(0, size());
      event.currentTarget.value = clean;
      own.onInput(clean);
      if (clean.length === size()) own.onComplete?.(clean);
    }}/>
    <span class="kit-code-boxes" aria-hidden="true">{Array.from({ length: size() }, (_, index) => <i data-at={index === Math.min(own.value.length, size() - 1) || undefined}>{own.value[index]}</i>)}</span></>}</FormField>;
}
