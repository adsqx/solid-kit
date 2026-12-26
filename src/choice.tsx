// Choices. A box, a switch and a round button are one native input each: forms, labels, keys and readers work as they always do.
import { Show, createUniqueId, flag, isServer, splitProps, watchDom, type JSX } from "#solid";
import { KitButton, type KitButtonProps } from "./button";
import { Each } from "./each";
import { cls, fixed, give, has, invoke, once, passed, root, slot, styleWith, when, type Part, type Slot } from "./presentation";
import "./choice.css";

type ChoiceProps = Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange" | "children"> & {
  children?: Slot; hint?: Slot; onChange?: ((checked: boolean) => void) | undefined; rootClass?: string | undefined;
};
function choice(type: "checkbox" | "radio", role: "switch" | undefined, props: ChoiceProps & { indeterminate?: boolean | undefined }) {
  const id = createUniqueId(), hint = once(props, "hint"), attrs = root(props, ["children", "hint", "onChange", "rootClass", "indeterminate", "ref", "aria-describedby"], role ? "kit-switch" : "kit-check", {
    type, role, get "aria-describedby"() { return props["aria-describedby"] ?? (has(hint()) ? id : undefined); }, ref: (element: HTMLInputElement) => { input = element; give(props.ref, element); },
    onChange() {
      const next = input.checked;
      props.onChange?.(next);
      if (passed(props, "checked") && type === "checkbox") input.checked = Boolean(props.checked);  // controlled: the page decides
    },
  });
  let input!: HTMLInputElement;
  const made = <label class={cls("kit-option", props.rootClass)}>
    <input {...attrs}/>
    {/*@once*/ slot(props, "children", label => <span>{label()}{/*@once*/ when(fixed(props, "hint"), () => has(hint()), () => <small id={id}>{hint()}</small>)}</span>)}
  </label>;
  // With the drawing: what fails in reading it goes to the boundary of the page, as the rest of the block does.
  if (!isServer && passed(props, "indeterminate")) watchDom(() => Boolean(props.indeterminate), some => { input.indeterminate = some; });
  return made;
}
/** `indeterminate`: some of the things under it are chosen. */
export const Checkbox = (props: ChoiceProps & { indeterminate?: boolean | undefined }) => choice("checkbox", undefined, props);
/** On or off, at once. */
export const Switch = (props: ChoiceProps) => choice("checkbox", "switch", props);

export type RadioOption<T extends string> = { value: T; label: Slot; hint?: Slot; disabled?: boolean | undefined };
export function RadioGroup<T extends string>(props: Omit<Part<HTMLDivElement>, "onChange" | "children"> & {
  label: string; options: readonly RadioOption<T>[]; value: T | undefined; onChange: (value: T) => void; name?: string | undefined; disabled?: boolean | undefined; required?: boolean | undefined;
}) {
  const generated = createUniqueId(), attrs = root(props, ["label", "options", "value", "onChange", "name", "disabled", "required", "ref"], "kit-radios");
  let host!: HTMLDivElement;
  // The browser has already moved the mark: when the page keeps the old value, it goes back.
  const change = (value: T) => { props.onChange(value); for (const input of host.querySelectorAll("input")) input.checked = input.value === props.value; };
  return <div role="radiogroup" aria-label={props.label} aria-required={flag(props.required)} {...attrs} ref={element => { host = element; give(props.ref, element); }}><Each of={props.options} by={option => option.value}>{option => choice("radio", undefined, {
    get name() { return props.name ?? generated; }, value: option().value, get checked() { return props.value === option().value; }, get disabled() { return props.disabled || option().disabled; }, get required() { return props.required; },
    onChange: () => change(option().value), get children() { return option().label; }, get hint() { return option().hint; } })}</Each></div>;
}

export type Segment<T extends string> = { value: T; label: Slot; tone?: "up" | "down" | undefined; disabled?: boolean | undefined };
type ButtonsProps<T extends string> = Omit<Part<HTMLDivElement>, "onChange" | "children"> & {
  label: string; options: readonly Segment<T>[];
  look?: "pills" | "track" | undefined; fill?: boolean | undefined; disabled?: boolean | undefined;
  columns?: number | undefined; /** When they need more than one row, the rows are about the same length: no button is left alone in the last one. */ even?: boolean | undefined;
  /** Sends the value with a form. */ name?: string | undefined;
  optionProps?: ((option: Segment<T>) => Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onClick" | "disabled">) | undefined;
};
/** One choice out of a few. pills: separate buttons, track: one rail with a moving fill. */
export const Segments = <T extends string>(props: ButtonsProps<T> & { value: T; onChange: (value: T) => void }) =>
  buttons(props, value => props.value === value, value => props.onChange(value));
/** The same buttons, any number of them pressed. */
export const ToggleGroup = <T extends string>(props: ButtonsProps<T> & { value: readonly T[]; onChange: (value: T[]) => void }) =>
  buttons(props, value => props.value.includes(value), value => props.onChange(props.value.includes(value) ? props.value.filter(item => item !== value) : [...props.value, value]));

function buttons<T extends string>(props: ButtonsProps<T>, on: (value: T) => boolean, press: (value: T) => void) {
  const attrs = root(props as typeof props & { value?: unknown; onChange?: unknown }, ["label", "options", "look", "fill", "disabled", "columns", "even", "name", "style", "optionProps", "onKeyDown", "value", "onChange"], "kit-segments");
  return <div {...attrs} style={props.columns ? styleWith(props.style, "--columns", String(props.columns)) : props.style} role="group" aria-label={props.label}
    data-look={props.look ?? "pills"} data-fill={props.fill || undefined} data-columns={props.columns} data-even={props.even || undefined}
    onKeyDown={event => {
      invoke(props.onKeyDown, event);
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key], all = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(":scope > button:not(:disabled)")), at = all.indexOf(event.target as HTMLButtonElement);
      if (!step || at < 0 || event.defaultPrevented) return;
      event.preventDefault();
      const way = event.key.endsWith("t") && getComputedStyle(event.currentTarget).direction === "rtl" ? -step : step;
      all[(at + way + all.length) % all.length]!.focus();
    }}>
    <Each of={props.options} by={option => option.value}>{option => { const extra = props.optionProps?.(option()) ?? {}; return <><button type="button" {...extra} data-tone={option().tone} aria-pressed={flag(on(option().value))}
      disabled={props.disabled || option().disabled} onClick={() => press(option().value)}>{option().label}</button><Show when={props.name && on(option().value)}><input type="hidden" name={props.name} value={option().value} disabled={props.disabled}/></Show></>; }}</Each>
  </div>;
}
/** One button that stays pressed. */
export function Toggle(props: Omit<KitButtonProps, "onChange"> & { pressed: boolean; onChange: (pressed: boolean) => void }) {
  const [own, rest] = splitProps(props, ["pressed", "onChange", "onClick"]);
  return <KitButton look="quiet" {...rest} aria-pressed={flag(own.pressed)} onClick={event => { invoke(own.onClick, event); if (!event.defaultPrevented) own.onChange(!own.pressed); }}/>;
}
