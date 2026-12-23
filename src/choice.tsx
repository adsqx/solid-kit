// Choices. A box, a switch and a round button are one native input each: forms, labels, keys and readers work as they always do.
import { For, Show, createEffect, createUniqueId, splitProps, type JSX } from "solid-js";
import { KitButton, type KitButtonProps } from "./button";
import { cls, give, has, once, root, slot, styleWith, type Part, type Slot } from "./presentation";
import "./choice.css";

type ChoiceProps = Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange" | "children"> & {
  children?: Slot; hint?: Slot; onChange?: ((checked: boolean) => void) | undefined; rootClass?: string | undefined;
};
function choice(type: "checkbox" | "radio", role: "switch" | undefined, props: ChoiceProps & { indeterminate?: boolean | undefined }) {
  const [own, rest] = splitProps(props, ["children", "hint", "onChange", "rootClass", "indeterminate", "ref"]), id = createUniqueId(), hint = once(own, "hint"), attrs = root(role ? "kit-switch" : "kit-check", rest);
  let input!: HTMLInputElement;
  if ("indeterminate" in own) createEffect(() => { input.indeterminate = Boolean(own.indeterminate); });
  return <label class={cls("kit-option", own.rootClass)}>
    <input aria-describedby={has(hint()) ? id : undefined} {...attrs} ref={element => { input = element; give(own.ref, element); }} type={type} role={role}
      onChange={event => {
        const next = event.currentTarget.checked;
        own.onChange?.(next);
        if ("checked" in rest && type === "checkbox") event.currentTarget.checked = Boolean(rest.checked);  // controlled: the page decides
      }}/>
    {slot(own, "children", label => <span>{label()}<Show when={has(hint())}><small id={id}>{hint()}</small></Show></span>)}
  </label>;
}
/** `indeterminate`: some of the things under it are chosen. */
export const Checkbox = (props: ChoiceProps & { indeterminate?: boolean | undefined }) => choice("checkbox", undefined, props);
/** On or off, at once. */
export const Switch = (props: ChoiceProps) => choice("checkbox", "switch", props);

export type RadioOption<T extends string> = { value: T; label: Slot; hint?: Slot; disabled?: boolean | undefined };
export function RadioGroup<T extends string>(props: Omit<Part<HTMLDivElement>, "onChange" | "children"> & {
  label: string; options: readonly RadioOption<T>[]; value: T | undefined; onChange: (value: T) => void; name?: string | undefined; disabled?: boolean | undefined;
}) {
  const generated = createUniqueId(), [own, rest] = splitProps(props, ["label", "options", "value", "onChange", "name", "disabled"]), attrs = root("kit-radios", rest);
  return <div role="radiogroup" aria-label={own.label} {...attrs}><For each={own.options}>{option => choice("radio", undefined, {
    name: own.name ?? generated, value: option.value, get checked() { return own.value === option.value; }, get disabled() { return own.disabled || option.disabled; },
    onChange: () => own.onChange(option.value), children: option.label, hint: option.hint })}</For></div>;
}

export type Segment<T extends string> = { value: T; label: Slot; tone?: "up" | "down" | undefined; disabled?: boolean | undefined };
type ButtonsProps<T extends string> = Omit<Part<HTMLDivElement>, "onChange" | "children"> & {
  label: string; options: readonly Segment<T>[];
  look?: "pills" | "track" | undefined; fill?: boolean | undefined; disabled?: boolean | undefined;
  columns?: number | undefined;
  optionProps?: ((option: Segment<T>) => Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onClick" | "disabled">) | undefined;
};
/** One choice out of a few. pills: separate buttons, track: one rail with a moving fill. */
export const Segments = <T extends string>(props: ButtonsProps<T> & { value: T; onChange: (value: T) => void }) =>
  buttons(props, value => props.value === value, value => props.onChange(value));
/** The same buttons, any number of them pressed. */
export const ToggleGroup = <T extends string>(props: ButtonsProps<T> & { value: readonly T[]; onChange: (value: T[]) => void }) =>
  buttons(props, value => props.value.includes(value), value => props.onChange(props.value.includes(value) ? props.value.filter(item => item !== value) : [...props.value, value]));

function buttons<T extends string>(props: ButtonsProps<T>, on: (value: T) => boolean, press: (value: T) => void) {
  const [own, , rest] = splitProps(props, ["label", "options", "look", "fill", "disabled", "columns", "style", "optionProps"], ["value", "onChange"] as never[]), attrs = root("kit-segments", rest as Part<HTMLDivElement>);
  return <div {...attrs} style={own.columns ? styleWith(own.style, "--columns", String(own.columns)) : own.style} role="group" aria-label={own.label}
    data-look={own.look ?? "pills"} data-fill={own.fill || undefined} data-columns={own.columns}>
    <For each={own.options}>{option => <button type="button" {...own.optionProps?.(option)} data-tone={option.tone} aria-pressed={on(option.value)}
      disabled={own.disabled || option.disabled} onClick={() => press(option.value)}>{option.label}</button>}</For>
  </div>;
}
/** One button that stays pressed. */
export function Toggle(props: Omit<KitButtonProps, "onChange"> & { pressed: boolean; onChange: (pressed: boolean) => void }) {
  const [own, rest] = splitProps(props, ["pressed", "onChange"]);
  return <KitButton look="quiet" {...rest} aria-pressed={own.pressed} onClick={() => own.onChange(!own.pressed)}/>;
}
