// Select and Combobox are one picker: the same list in the same card, opened from a button or from a text field.
import { For, Show, createMemo, createSignal, createUniqueId, splitProps, type JSX } from "solid-js";
import { FormField, type CommonField } from "./field";
import { CloseIcon } from "./icons";
import { Options, createOptions, normalized, type ListOption } from "./list";
import { Panel } from "./popover";
import { bag, cls, give, invoke, root, type Part, type Slot } from "./presentation";
import { Badge } from "./values";

export type ComboOption = ListOption;
type Value = string | null | readonly string[];
type PickerProps<T extends ListOption, V extends Value = Value> = Omit<Part<HTMLDivElement>, keyof CommonField | "children"> & Omit<CommonField, "label" | "rootClass"> & {
  label: string; options: readonly T[]; placeholder?: string | undefined; disabled?: boolean | undefined; required?: boolean | undefined;
  /** Sends the value with a form. */
  name?: string | undefined;
  /** A list of values allows several at once. */
  value: V; onValueChange: (value: V extends readonly string[] ? string[] : string, option: T) => void;
  noResults?: Slot; renderOption?: ((option: T) => Slot) | undefined;
};
export type SelectProps<T extends ListOption = ListOption, V extends Value = Value> = PickerProps<T, V> & { /** What the closed button shows. */ renderValue?: ((options: readonly T[]) => Slot) | undefined };
export type ComboboxProps<T extends ListOption = ListOption, V extends Value = Value> = PickerProps<T, V> & {
  filter?: ((option: T, query: string) => boolean) | undefined;
  /** The words typed so far, to ask a server for `options`; `loading` says that they are on their way. */
  onQuery?: ((query: string) => void) | undefined; loading?: boolean | undefined;
  inputProps?: Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "value" | "role" | "type" | "onInput" | "onClick"
    | "onKeyDown" | "aria-controls" | "aria-activedescendant" | "aria-expanded" | "aria-autocomplete"> | undefined;
};
/** One of a list, or several when `value` is a list. The closed control is a button; typing jumps to a name. */
export const Select = <T extends ListOption, V extends Value>(props: SelectProps<T, V>) => pick(props as unknown as SelectProps<T>, undefined);
/** A text field that narrows the list as you type. Option values must be unique. */
export const Combobox = <T extends ListOption, V extends Value>(props: ComboboxProps<T, V>) => pick(props as unknown as ComboboxProps<T>, props as unknown as ComboboxProps<T>);

function pick<T extends ListOption>(props: PickerProps<T> & { renderValue?: SelectProps<T>["renderValue"] }, typing: ComboboxProps<T> | undefined) {
  const base = "kit-combobox-" + createUniqueId();
  const chosen = (value: string) => Array.isArray(props.value) ? props.value.includes(value) : props.value === value, many = () => Array.isArray(props.value);
  const picked = createMemo(() => props.options.filter(option => chosen(option.value))), words = () => picked().map(option => option.label).join(", ");
  const [open, setOpen] = createSignal(false), [query, setQuery] = createSignal(""), [editing, setEditing] = createSignal(false);
  const names = createMemo(() => editing() && !typing?.filter ? props.options.map(option => normalized(option.label)) : []);
  const choices = createMemo(() => {
    if (!editing()) return props.options;
    const text = query(), plain = normalized(text), known = names();
    return props.options.filter((option, index) => typing?.filter ? typing.filter(option, text) : known[index]!.includes(plain));
  });
  const list = createOptions(choices, base);
  let host!: HTMLDivElement, control!: HTMLInputElement | HTMLButtonElement, typed = "", typedAt = 0;
  const show = () => {
    if (open() || props.disabled) return;
    setQuery(many() ? "" : words()); setEditing(false); setOpen(true);
    list.setActive(typing ? undefined : picked()[0]?.value);
    if (!typing) queueMicrotask(() => { const id = list.activeId(); if (id) document.getElementById(id)?.scrollIntoView({ block: "nearest" }); });
  };
  const close = () => { setOpen(false); setEditing(false); setQuery(""); list.setActive(undefined); };
  const say = (value: string | string[], option: T) => (props.onValueChange as (value: string | string[], option: T) => void)(value, option);
  const choose = (option: T) => {
    if (many()) {
      const now = props.value as readonly string[];
      say(chosen(option.value) ? now.filter(value => value !== option.value) : [...now, option.value], option);
      setQuery(""); setEditing(false);
    } else { say(option.value, option); close(); }
    control.focus({ preventScroll: true });
  };
  const key = (event: KeyboardEvent) => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key], now = list.option();
    if (step) { event.preventDefault(); if (typing || open()) { show(); list.move(step); } else show(); }
    else if (event.key === "Tab") close();
    else if (event.key === "Enter" && open() && (now || !typing)) { event.preventDefault(); if (now) choose(now); else close(); }
    else if (event.key === "Backspace" && typing && many() && !query() && picked().length) choose(picked().at(-1)!);
    else if (!typing) {
      if (event.key === " " && !(open() && typed && event.timeStamp - typedAt < 600)) { event.preventDefault(); if (open() && now) choose(now); else show(); }
      else if (open() && (event.key === "Home" || event.key === "End")) { event.preventDefault(); list.setActive(undefined); list.move(event.key === "Home" ? 1 : -1); }
      else if (event.key.length === 1) {
        typed = event.timeStamp - typedAt > 600 ? event.key : typed + event.key; typedAt = event.timeStamp;
        event.preventDefault(); show();
        const all = props.options.filter(option => !option.disabled), start = typed.length === 1 ? all.findIndex(option => option.value === now?.value) + 1 : 0;
        const found = [...all.slice(start), ...all.slice(0, start)].find(option => normalized(option.label).startsWith(normalized(typed)));
        if (found) { list.setActive(found.value); document.getElementById(list.id(found.value))?.scrollIntoView({ block: "nearest" }); }
      }
    }
  };
  const [field] = splitProps(props as PickerProps<T>, ["label", "hint", "error", "icon", "suffix", "parts", "id", "aria-describedby", "aria-invalid"]);
  const [, rest] = splitProps(props as PickerProps<T> & ComboboxProps<T> & SelectProps<T>, ["label", "hint", "error", "icon", "suffix", "parts", "id", "aria-describedby", "aria-invalid", "options", "placeholder", "disabled", "required", "name", "value", "onValueChange", "noResults",
    "renderOption", "renderValue", "filter", "onQuery", "loading", "inputProps", "ref", "onFocusOut"]), attrs = root(typing ? "kit-choice-root kit-combobox" : "kit-choice-root kit-select", rest);
  const aria = { role: "combobox", get "aria-expanded"() { return open(); }, get "aria-controls"() { return open() ? list.listId : undefined; }, get "aria-activedescendant"() { return open() ? list.activeId() : undefined; } } as const;
  const input = splitProps(typing ? bag(typing, "inputProps") : {} as NonNullable<ComboboxProps["inputProps"]>, ["ref", "class", "id"]);
  return <div {...attrs} ref={element => { host = element; give(props.ref, element); }}
    onFocusOut={event => { invoke(props.onFocusOut, event); if (event.relatedTarget instanceof Node && !host.contains(event.relatedTarget)) close(); }}>
    <FormField {...field} id={input[0].id ?? props.id ?? base}>{state => <>
      {typing ? <>
        <Show when={many()}><For each={picked()}>{option => <Badge class="kit-chip">{option.label}<button type="button" tabindex="-1" aria-label={"Remove " + option.label} onClick={() => choose(option)}><CloseIcon/></button></Badge>}</For></Show>
        <input autocomplete="off" placeholder={many() && picked().length ? undefined : props.placeholder} disabled={props.disabled} required={props.required} {...input[1]} {...state} {...aria} type="text" aria-autocomplete="list"
          class={cls("kit-combobox-input", input[0].class)} ref={element => { control = element; give(input[0].ref, element); }} value={open() ? query() : many() ? "" : words()}
          onClick={show} onKeyDown={key} onInput={event => { setQuery(event.currentTarget.value); setEditing(true); list.setActive(undefined); setOpen(true); typing.onQuery?.(event.currentTarget.value); }}/></>
      : <button type="button" {...state} {...aria} aria-haspopup="listbox" aria-required={props.required} class="kit-select-button" disabled={props.disabled} ref={element => { control = element; }}
          onClick={() => open() ? close() : show()} onKeyDown={key}><Show when={picked().length} fallback={<span class="kit-placeholder">{props.placeholder ?? "\u00a0"}</span>}>{props.renderValue ? props.renderValue(picked()) : <span>{words()}</span>}</Show></button>}
      {props.name && <For each={many() ? props.value as readonly string[] : [props.value as string ?? ""]}>{value => <input type="hidden" name={props.name} value={value} disabled={props.disabled}/>}</For>}</>}</FormField>
    <Show when={open()}>
      <Panel anchor={() => control.closest(".kit-field-box") ?? control} placement={() => ({})} inside={node => host.contains(node)} onClose={close} role="presentation" class="kit-choice-popup">
        <Options list={list} label={props.label} chosen={chosen} many={many()} onPick={choose} render={props.renderOption} empty={typing?.loading ? "…" : props.noResults}/></Panel></Show>
  </div>;
}
