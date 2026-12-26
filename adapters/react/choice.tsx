/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { Fragment, useId, useLayoutEffect } from "react";
import { KitButton, type KitButtonProps } from "./button";
import { cls, css, has, part, useElement, type Native, type Part, type Slot } from "./presentation";
import "../../src/choice.css";
type ChoiceProps = Omit<Native<"input">, "type" | "onChange" | "children"> & {
  children?: Slot; hint?: Slot; onChange?: ((checked: boolean) => void) | undefined; rootClass?: string | undefined;
};
type CheckProps = ChoiceProps & { indeterminate?: boolean | undefined };
function Choice({ type, role, children, hint, rootClass, onChange, indeterminate, ref, ...rest }: CheckProps & { type: "checkbox" | "radio" }) {
  const id = useId(), [node, connect] = useElement(ref);
  useLayoutEffect(() => {
    if (node.current) node.current.indeterminate = !!indeterminate;
  }, [indeterminate, node]);
  return <label className={cls("kit-option", rootClass)}>
    <input {...part(role === "switch" ? "kit-switch" : "kit-check", rest)} type={type} role={role} ref={connect}
      aria-describedby={rest["aria-describedby"] ?? (has(hint) ? id : undefined)}
      onChange={event => {
        onChange?.(event.currentTarget.checked);
        if (indeterminate) event.currentTarget.indeterminate = true;
      }}/>
    {(has(children) || has(hint)) && <span>{children}{has(hint) && <small id={id}>{hint}</small>}</span>}
  </label>;
}
export const Checkbox = (props: CheckProps) => <Choice {...props} type="checkbox"/>;
export const Switch = (props: ChoiceProps) => <Choice {...props} type="checkbox" role="switch"/>;

export type RadioOption<T extends string> = { value: T; label: Slot; hint?: Slot; disabled?: boolean | undefined };
export function RadioGroup<T extends string>({ label, options, value, onChange, name, disabled, required, ...rest }: Omit<Part<HTMLDivElement>, "onChange" | "children"> & {
  label: string; options: readonly RadioOption<T>[]; value: T | undefined; onChange: (value: T) => void; name?: string | undefined; disabled?: boolean | undefined; required?: boolean | undefined;
}) {
  const generated = useId();
  return <div role="radiogroup" aria-label={label} aria-required={required} {...part("kit-radios", rest)}>
    {options.map(item => <Choice key={item.value} type="radio" name={name ?? generated} value={item.value} checked={value === item.value} disabled={disabled || item.disabled}
      required={required} onChange={() => onChange(item.value)} hint={item.hint}>{item.label}</Choice>)}
  </div>;
}
export type Segment<T extends string> = { value: T; label: Slot; tone?: "up" | "down" | undefined; disabled?: boolean | undefined };
type ButtonsProps<T extends string> = Omit<Part<HTMLDivElement>, "onChange"> & {
  label: string; options: readonly Segment<T>[];
  look?: "pills" | "track" | undefined; fill?: boolean | undefined; disabled?: boolean | undefined;
  columns?: number | undefined; /** When they need more than one row, the rows are about the same length: no button is left alone in the last one. */ even?: boolean | undefined; name?: string | undefined;
  optionProps?: ((option: Segment<T>) => Omit<Native<"button">, "children" | "onClick">) | undefined;
};
export function Segments<T extends string>({ value, onChange, ...rest }: ButtonsProps<T> & { value: T; onChange: (value: T) => void }) {
  return <Buttons {...rest} selected={v => v === value} press={onChange}/>;
}
export function ToggleGroup<T extends string>({ value, onChange, ...rest }: ButtonsProps<T> & { value: readonly T[]; onChange: (value: T[]) => void }) {
  return <Buttons {...rest} selected={v => value.includes(v)} press={v => onChange(value.includes(v) ? value.filter(item => item !== v) : [...value, v])}/>;
}
function Buttons<T extends string>({ label, options, look = "pills", fill, disabled, columns, even, name, style, optionProps, onKeyDown, selected, press, children, ...rest }: ButtonsProps<T> & {
  selected: (value: T) => boolean; press: (value: T) => void;
}) {
  return <div {...part("kit-segments", rest)} style={columns ? css(style, { "--columns": columns }) : style} role="group" aria-label={label}
    data-look={look} data-fill={fill || undefined} data-columns={columns} data-even={even || undefined}
    onKeyDown={event => {
      onKeyDown?.(event);
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!step || event.defaultPrevented) return;
      const all = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(":scope > button:not(:disabled)")), at = all.indexOf(event.target as HTMLButtonElement);
      if (at < 0) return;
      event.preventDefault();
      const way = event.key.endsWith("t") && getComputedStyle(event.currentTarget).direction === "rtl" ? -step : step;
      all[(at + way + all.length) % all.length]!.focus();
    }}>
    {options.map(option => {
      const extra = optionProps?.(option), on = selected(option.value), off = disabled || option.disabled || extra?.disabled;
      return <Fragment key={option.value}><button type="button" {...extra} data-tone={option.tone} aria-pressed={on}
        disabled={off} onClick={() => press(option.value)}>{option.label}</button>
        {name && on && <input type="hidden" name={name} value={option.value} disabled={disabled}/>}</Fragment>;
    })}{children}
  </div>;
}
export function Toggle({ pressed, onChange, onClick, ...rest }: Omit<KitButtonProps, "onChange"> & { pressed: boolean; onChange: (pressed: boolean) => void }) {
  return <KitButton look="quiet" {...rest} aria-pressed={pressed} onClick={event => { onClick?.(event); if (!event.defaultPrevented) onChange(!pressed); }}/>;
}
