/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ControlActions, FormField, splitField, type ClearProps, type CommonField } from "./field";
import { CloseIcon } from "./icons";
import { left } from "./layer";
import { Options, useOptions, normalized, type ListOption } from "./list";
import { Panel } from "./popover";
import { part, useElement, type Native, type Part, type Slot } from "./presentation";
import { Badge } from "./values";

export type ComboOption = ListOption;
type Value = string | null | undefined | readonly string[];
type PickerProps<T extends ListOption, V extends Value = Value> = Omit<Part<HTMLDivElement>, keyof CommonField | "children"> & Omit<CommonField, "label" | "rootClass"> & ClearProps & {
  label: string; options: readonly T[]; placeholder?: string | undefined; disabled?: boolean | undefined; required?: boolean | undefined;
  /** Sends the value with a form. */
  name?: string | undefined;
  /** A list of values allows several at once. */
  value: V; onValueChange: (value: V extends readonly string[] ? string[] : string, option: T) => void;
  /** Name of the button on a chosen one, when there are several. */
  removeLabel?: ((option: T) => string) | undefined;
  noResults?: Slot; renderOption?: ((option: T) => Slot) | undefined;
};
export type SelectProps<T extends ListOption = ListOption, V extends Value = Value> = PickerProps<T, V> & { /** What the closed button shows. */ renderValue?: ((options: readonly T[]) => Slot) | undefined };
export type ComboboxProps<T extends ListOption = ListOption, V extends Value = Value> = PickerProps<T, V> & {
  filter?: ((option: T, query: string) => boolean) | undefined;
  /** The words typed so far, and "" when they are gone, to ask a server for `options`: what it answers is shown as it is, unless
   * there is a `filter`. `loading` says that the answer is on its way. What was chosen stays known when it is not in the answer. */
  onQuery?: ((query: string) => void) | undefined; loading?: boolean | undefined;
  inputProps?: Omit<Native<"input">, "value" | "role" | "type" | "onInput" | "onClick"
    | "onKeyDown" | "aria-controls" | "aria-activedescendant" | "aria-expanded" | "aria-autocomplete"> | undefined;
};

export function Select<T extends ListOption, V extends Value = string | null | undefined>(props: SelectProps<T, V>) {
  return <Picker {...props} typing={false}/>;
}
export function Combobox<T extends ListOption, V extends Value = string | null | undefined>(props: ComboboxProps<T, V>) {
  return <Picker {...props} typing/>;
}
function Picker<T extends ListOption, V extends Value>(props: SelectProps<T, V> & ComboboxProps<T, V> & { typing: boolean }) {
  const [field, { typing, value, options, placeholder, disabled, required, name, onValueChange, noResults, renderOption, renderValue,
    onClear, clearLabel, removeLabel, filter, onQuery, loading, inputProps, ref, onBlur, ...rest }] = splitField(props);
  const [root, connect] = useElement(ref), [input, attach] = useElement(inputProps?.ref), button = useRef<HTMLButtonElement>(null);
  const control = () => input.current ?? button.current;
  const focus = () => control()?.focus({ preventScroll: true });
  const [open, setOpen] = useState(false), [query, setQuery] = useState<string>();
  const values = useMemo((): readonly string[] => typeof value === "string" ? [value] : value ?? [], [value]);
  const chosen = (v: string) => values.includes(v), many = Array.isArray(value);
  // Retain labels for selected values only when a remote query changes the response.
  const previous = useRef<readonly T[]>([]);
  const picked = useMemo(() => {
    const wanted = new Set(values), found = new Map<string, T>();
    if (wanted.size) for (const list of [previous.current, options]) {
      for (const item of list) if (wanted.has(item.value)) found.set(item.value, item);
    }
    return [...wanted].flatMap(v => found.get(v) ?? []);
  }, [values, options]);
  useLayoutEffect(() => { previous.current = picked; }, [picked]);
  const words = picked.map(option => option.label).join(", ");
  const local = query !== undefined && (filter || !onQuery);
  const names = useMemo(() => local && !filter ? options.map(option => normalized(option.label)) : [], [options, local, filter]);
  const choices = useMemo(() => {
    if (!open) return [];
    if (!local || query === undefined) return options;
    const plain = normalized(query);
    return options.filter((option, i) => filter ? filter(option, query) : names[i]!.includes(plain));
  }, [open, options, local, query, filter, names]);
  const list = useOptions(choices);
  const typed = useRef({ text: "", at: -Infinity });
  function show() {
    if (open || disabled) return;
    setOpen(true); setQuery(undefined);
    list.setActive(typing ? undefined : picked[0]?.value);
  }
  function clearQuery() { setQuery(undefined); if (query) onQuery?.(""); }
  function close() { setOpen(false); clearQuery(); list.setActive(undefined); }
  function choose(option: T) {
    const next = many ? chosen(option.value) ? values.filter(v => v !== option.value) : [...values, option.value] : option.value;
    onValueChange(next as V extends readonly string[] ? string[] : string, option);
    if (many) clearQuery(); else close();
    focus();
  }
  function key(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key], now = list.option;
    if (step) {
      event.preventDefault();
      if (open) list.move(step);
      else {
        show();
        if (typing) list.setActive((step > 0 ? options.find(o => !o.disabled) : [...options].reverse().find(o => !o.disabled))?.value);
      }
    } else if (event.key === "Tab") close();
    else if (event.key === "Enter" && open) { event.preventDefault(); if (now) choose(now); else close(); }
    else if (event.key === "Backspace" && typing && many && !query && picked.length) choose(picked.at(-1)!);
    else if (!typing) {
      const buffer = typed.current;
      if (event.key === " " && !(open && buffer.text && event.timeStamp - buffer.at < 600)) {
        event.preventDefault(); if (open && now) choose(now); else show();
      } else if (open && (event.key === "Home" || event.key === "End")) {
        event.preventDefault(); list.move(event.key === "Home" ? 1 : -1, true);
      } else if (event.key.length === 1) {
        buffer.text = event.timeStamp - buffer.at > 600 ? event.key : buffer.text + event.key;
        buffer.at = event.timeStamp;
        event.preventDefault(); show();
        const again = [...buffer.text].every(letter => letter === buffer.text[0]), text = normalized(again ? event.key : buffer.text);
        const all = options.filter(option => !option.disabled), start = again ? all.findIndex(option => option.value === now?.value) + 1 : 0;
        const found = [...all.slice(start), ...all.slice(0, start)].find(option => normalized(option.label).startsWith(text));
        if (found) list.setActive(found.value);
      }
    }
  }
  const aria = { role: "combobox", "aria-expanded": open, "aria-controls": open ? list.listId : undefined, "aria-activedescendant": open ? list.activeId : undefined };
  return <div {...part(typing ? "kit-choice-root kit-combobox" : "kit-choice-root kit-select", rest)} ref={connect}
    onBlur={event => { onBlur?.(event); if (!event.defaultPrevented && left(event.currentTarget, event)) close(); }}>
    <FormField {...field} id={inputProps?.id ?? field.id}>{state => <>
      {typing ? <>
        {many && picked.map(option => <Badge key={option.value} className="kit-chip">{option.label}<button type="button" disabled={disabled} tabIndex={-1}
          aria-label={removeLabel?.(option) ?? "Remove " + option.label} onClick={() => choose(option)}><CloseIcon/></button></Badge>)}
        <input autoComplete="off" placeholder={many && picked.length ? undefined : placeholder} disabled={disabled} aria-required={required}
          {...part("kit-combobox-input", inputProps)} {...state} {...aria} type="text" aria-autocomplete="list" ref={attach}
          value={query ?? (many ? "" : words)} onClick={show} onKeyDown={key} onChange={event => {
            inputProps?.onChange?.(event);
            if (event.defaultPrevented) return;
            setQuery(event.currentTarget.value); list.setActive(undefined); setOpen(true); onQuery?.(event.currentTarget.value);
          }}/>
      </> : <button type="button" {...state} {...aria} aria-haspopup="listbox" aria-required={required} className="kit-select-button" disabled={disabled} ref={button}
        onClick={() => open ? close() : show()} onKeyDown={key} onKeyUp={event => { if (event.key === " ") event.preventDefault(); }}>
        {picked.length ? renderValue ? renderValue(picked) : <span>{words}</span> : <span className="kit-placeholder">{placeholder ?? "\u00a0"}</span>}
      </button>}
      <ControlActions {...{ onClear, clearLabel, required, disabled, focus }} filled={values.some(Boolean)}/>
      {name && (many ? values : [values[0] ?? ""]).map(v => <input key={v} type="hidden" name={name} value={v} disabled={disabled}/>)}
    </>}</FormField>
    {open && <Panel anchor={() => control()?.closest(".kit-field-box") ?? control()} placement={() => ({})} inside={node => !!root.current?.contains(node)}
      onClose={close} role="presentation" className="kit-choice-popup" attrs={{ onMouseDown: event => event.preventDefault() }}>
      <Options list={list} label={props.label} chosen={chosen} many={many} onPick={choose} render={renderOption} empty={loading ? "…" : noResults}/>
    </Panel>}
  </div>;
}
