// Fields: one frame (label, box, hint, error) around any control, native or your own.
import { Dynamic, createUniqueId, splitProps, untrack, type JSX } from "#solid";
import { cls, dress, fixed, has, once, part, root, slot, styleWith, when, type Part, type Slot } from "./presentation";
import type { Tone } from "./values";
import "./field.css";

const inside = (props: { icon?: Slot; suffix?: Slot }, control: () => Slot) => <>
  {/*@once*/ slot(props, "icon", icon => <span class="kit-field-icon" aria-hidden="true">{icon()}</span>)}{/*@once*/ untrack(control)}
  {/*@once*/ slot(props, "suffix", suffix => <span class="kit-field-suffix">{suffix()}</span>)}</>;

/** Label + control + hint. The control is a slot, so any input, select or custom widget fits.
 * `for`: the control has this id, so its name is the label alone (use it when a button sits inside).
 * `bare`: the label stays for screen readers only. */
export function Field(props: Omit<Part<HTMLElement>, "for"> & { label: Slot; hint?: Slot; tone?: Tone | undefined; icon?: Slot; suffix?: Slot; bare?: boolean | undefined; for?: string | undefined; parts?: { label?: Part<HTMLElement> | undefined; box?: Part<HTMLSpanElement> | undefined; hint?: Part<HTMLSpanElement> | undefined } | undefined }) {
  const attrs = root(props, ["label", "hint", "tone", "icon", "suffix", "bare", "for", "children", "parts"], "kit-field", { get "data-bare"() { return props.bare || undefined; } }), label = part("kit-field-label", props, "label");
  return <Dynamic component={(props.for ? "div" : "label") as "div"} {...attrs as Part<HTMLDivElement>}>
    <Dynamic component={props.for ? "label" : "span"} {...label} for={props.for}>{props.label}</Dynamic>
    {/*@once*/ dress(<span class="kit-field-box">{/*@once*/ inside(props, () => <>{props.children}</>)}</span>, props, "box")}
    {/*@once*/ slot(props, "hint", hint => dress(<span class="kit-field-hint" data-tone={props.tone}>{hint()}</span>, props, "hint"))}
  </Dynamic>;
}
/** The box of a field alone, for an input with things around it: a search row, a chat line. */
export function InputGroup(props: Part<HTMLDivElement> & { icon?: Slot; suffix?: Slot }) {
  const attrs = root(props, ["icon", "suffix", "children"], "kit-field-box");
  return <div role="group" {...attrs}>{/*@once*/ inside(props, () => <>{props.children}</>)}</div>;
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
export const FormField = (props: CommonField & { children: (control: ControlState) => Slot }) => frame(props, "kit-field", state => <>{props.children(state)}</>);

function frame(props: CommonField, kind: string, control: (state: ControlState) => Slot) {
  const generated = createUniqueId(), id = () => props.id ?? "kit-input-" + generated, hint = once(props, "hint"), error = once(props, "error");
  const state: ControlState = {
    get id() { return id(); },
    get "aria-describedby"() { return [...new Set([...props["aria-describedby"]?.trim().split(/\s+/) ?? [], has(hint()) && id() + "-hint", has(error()) && id() + "-error"])].filter(Boolean).join(" ") || undefined; },
    get "aria-invalid"() { return has(error()) ? "true" : props["aria-invalid"]; },
  };
  const parts = () => <>
    {/*@once*/ dress(<label class="kit-field-label" for={id()}>{props.label}</label>, props, "label")}
    {/*@once*/ dress(<div class="kit-field-box">{/*@once*/ inside(props, () => untrack(() => control(state)))}</div>, props, "box")}
    {/*@once*/ when(fixed(props, "hint"), () => has(hint()), () => dress(<span class="kit-field-hint" id={id() + "-hint"}>{hint()}</span>, props, "hint"))}
    {/*@once*/ when(fixed(props, "error"), () => has(error()), () => dress(<span class="kit-field-hint" id={id() + "-error"} data-tone="down">{error()}</span>, props, "error"))}</>;
  if (fixed(props, "rootClass")) { const name = cls(kind, props.rootClass); return dress(<div class={name}>{/*@once*/ untrack(parts)}</div>, props, "root"); }
  const outer = part(kind, props, "root");
  return <div {...outer} class={cls(outer.class as string, props.rootClass)}>{/*@once*/ untrack(parts)}</div>;
}

export type TextFieldProps = Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & CommonField & {
  type?: "text" | "search" | "email" | "tel" | "url" | "password" | "number" | "date" | "time" | "datetime-local" | "month" | undefined;
};
export function TextField(props: TextFieldProps) {
  return frame(props, "kit-field", state => {
    const attrs = root(props, [...fieldProps, "type"], "", Object.defineProperty(state, "type", { get: () => props.type ?? "text", enumerable: true }));
    return <input {...attrs}/>;
  });
}
export type TextAreaFieldProps = JSX.TextareaHTMLAttributes<HTMLTextAreaElement> & CommonField & { /** The box grows with the text. */ grow?: boolean | undefined };
export function TextAreaField(props: TextAreaFieldProps) {
  return frame(props, "kit-field", state => {
    const attrs = root(props, [...fieldProps, "grow"], "", Object.defineProperty(state, "data-grow", { get: () => props.grow || undefined, enumerable: true }));
    return <textarea {...attrs}/>;
  });
}
export type SelectFieldProps = JSX.SelectHTMLAttributes<HTMLSelectElement> & CommonField;
export function SelectField(props: SelectFieldProps) {
  return frame(props, "kit-field", state => { const attrs = root(props, fieldProps, "", state); return <select {...attrs}/>; });
}

/** A number picked by dragging. `text` says the value in words when a bare number is not enough. A reader hears the value from
 * the control, so the number next to the label is for the eyes only. */
export function Slider(props: Omit<Part<HTMLLabelElement>, "onInput" | "children"> & {
  label: string; value: number; min: number; max: number; step?: number | undefined; text?: string | undefined; onInput: (value: number) => void;
  inputProps?: Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "min" | "max" | "step" | "onInput"> | undefined;
  labelProps?: Part<HTMLSpanElement> | undefined; outputProps?: JSX.OutputHTMLAttributes<HTMLOutputElement> | undefined;
}) {
  const attrs = root(props, ["label", "value", "min", "max", "step", "text", "onInput", "inputProps", "labelProps", "outputProps"], "kit-slider");
  const at = () => (props.max > props.min ? (props.value - props.min) / (props.max - props.min) * 100 : 0) + "%";
  return <label {...attrs}><span {...props.labelProps}>{props.label}</span><output aria-hidden="true" {...props.outputProps}>{props.text ?? props.value}</output>
    <input {...props.inputProps} type="range" aria-label={props.inputProps?.["aria-label"] ?? props.label} min={props.min} max={props.max} step={props.step ?? 1}
      value={props.value} aria-valuetext={props.text} style={styleWith(props.inputProps?.style, "--at", at())}
      onInput={event => props.onInput(event.currentTarget.valueAsNumber)}/></label>;
}

/** A code from a message, one box for each sign. It is one native input under the boxes, so pasting, the phone's
 * suggestion and a password manager work. */
export function CodeField(props: Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "onInput" | "value" | "maxLength" | "children"> & CommonField & {
  length?: number | undefined; value: string; onInput: (value: string) => void; onComplete?: ((value: string) => void) | undefined; letters?: boolean | undefined;
}) {
  const [own, , input] = splitProps(props, ["length", "value", "onInput", "onComplete", "letters"], fieldProps), size = () => own.length ?? 6;
  return frame(props, "kit-field kit-code", control => <>
    <input inputmode={own.letters ? "text" : "numeric"} autocomplete="one-time-code" {...input} {...control} value={own.value} onInput={event => {
      const clean = event.currentTarget.value.replace(own.letters ? /[^\p{L}\p{N}]/gu : /\D/g, "").slice(0, size());
      event.currentTarget.value = clean;
      own.onInput(clean);
      if (clean.length === size()) own.onComplete?.(clean);
    }}/>
    <span class="kit-code-boxes" aria-hidden="true">{Array.from({ length: size() }, (_, index) => <i data-at={index === Math.min(own.value.length, size() - 1) || undefined}>{own.value[index]}</i>)}</span></>);
}
