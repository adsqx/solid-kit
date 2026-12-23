import { children, createUniqueId, Show, splitProps, type JSX } from "solid-js";
import { part, type Part } from "./presentation";

export type FieldParts = {
  root?: Part<HTMLDivElement>;
  label?: Part<HTMLLabelElement>;
  box?: Part<HTMLDivElement>;
  hint?: Part<HTMLSpanElement>;
  error?: Part<HTMLSpanElement>;
};

type CommonField = {
  label: JSX.Element;
  hint?: JSX.Element;
  error?: JSX.Element;
  rootClass?: string;
  parts?: FieldParts;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: JSX.InputHTMLAttributes<HTMLInputElement>["aria-invalid"];
};
type State = { id: string; "aria-describedby"?: string; "aria-invalid"?: CommonField["aria-invalid"] };
const fieldProps = ["label","hint","error","id","rootClass","parts","aria-describedby","aria-invalid"] as const;

/** Shared label/description/validation wiring. Render one control with the supplied native attrs. */
export function FormField(props: CommonField & { children: (control: State) => JSX.Element }) {
  const generated = createUniqueId();
  const id = () => props.id ?? "kit-input-" + generated;
  const hint = children(() => props.hint), error = children(() => props.error);
  const has = (slot: typeof hint) => slot.toArray().some(part => part === 0 || part === "" ? part === 0 : Boolean(part));
  const describedBy = () => {
    const ids = [
      ...(props["aria-describedby"]?.trim().split(/\s+/).filter(Boolean) ?? []),
      has(hint) && id() + "-hint",
      has(error) && id() + "-error",
    ].filter(Boolean);
    return [...new Set(ids)].join(" ") || undefined;
  };
  const state: State = {
    get id() { return id(); },
    get "aria-describedby"() { return describedBy(); },
    get "aria-invalid"() { return has(error) ? true : props["aria-invalid"]; }
  };
  return <div {...part("kit-field", () => props.parts?.root)} class={["kit-field", props.parts?.root?.class, props.rootClass].filter(Boolean).join(" ")}>
    <label {...part("kit-field-label", () => props.parts?.label)} for={id()}>{props.label}</label>
    <div {...part("kit-field-box", () => props.parts?.box)}>{props.children(state)}</div>
    <Show when={has(hint)}><span {...part("kit-field-hint", () => props.parts?.hint)} id={id() + "-hint"}>{hint()}</span></Show>
    <Show when={has(error)}><span {...part("kit-field-hint", () => props.parts?.error)} id={id() + "-error"} data-tone="down">{error()}</span></Show>
  </div>;
}

export type TextFieldProps = Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & CommonField & {
  type?: "text" | "search" | "email" | "tel" | "url" | "password";
};
export function TextField(props: TextFieldProps) {
  const [field, type, input] = splitProps(props, fieldProps, ["type"]);
  return <FormField {...field}>{state => <input {...input} type={type.type ?? "text"} {...state}/>}</FormField>;
}

export type TextAreaFieldProps = JSX.TextareaHTMLAttributes<HTMLTextAreaElement> & CommonField;
export function TextAreaField(props: TextAreaFieldProps) {
  const [field, input] = splitProps(props, fieldProps);
  return <FormField {...field}>{state => <textarea {...input} {...state}/>}</FormField>;
}

export type SelectFieldProps = JSX.SelectHTMLAttributes<HTMLSelectElement> & CommonField;
export function SelectField(props: SelectFieldProps) {
  const [field, input] = splitProps(props, fieldProps);
  return <FormField {...field}>{state => <select {...input} {...state}/>}</FormField>;
}
