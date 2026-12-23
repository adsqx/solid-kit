// Choosing from a list with the keyboard, once for Select, Combobox and Command: the focus stays in the control and
// aria-activedescendant names the row it is on.
import { For, Show, createMemo, createSelector, createSignal, type Accessor } from "solid-js";
import { cls, type Slot } from "./presentation";
import "./list.css";

export type ListOption = { value: string; label: string; /** Options under one name follow each other. */ group?: string | undefined; disabled?: boolean | undefined };
/** Text as people type it: no case, no accents. */
export const normalized = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase().replaceAll("ł", "l");

export type OptionList<T extends ListOption> = ReturnType<typeof createOptions<T>>;
export function createOptions<T extends ListOption>(choices: Accessor<readonly T[]>, base: string) {
  const [active, setActive] = createSignal<string>(), id = (value: string) => base + "-option-" + encodeURIComponent(value);
  const option = createMemo(() => { const value = active(); return value === undefined ? undefined : choices().find(item => item.value === value && !item.disabled); });
  return {
    choices, id, listId: base + "-list", option, setActive,
    activeId: () => { const now = option(); return now && id(now.value); },
    /** By steps from the row it is on; with none, from the end the step comes from. */
    move(delta: number) {
      const open = choices().filter(item => !item.disabled), at = open.findIndex(item => item.value === active());
      const next = open[at < 0 ? (delta > 0 ? 0 : open.length - 1) : (at + delta + open.length) % open.length];
      setActive(next?.value);
      if (next) queueMicrotask(() => document.getElementById(id(next.value))?.scrollIntoView({ block: "nearest" }));
    },
  };
}

export function Options<T extends ListOption>(props: { list: OptionList<T>; label: string; chosen: (value: string) => boolean; many?: boolean | undefined; onPick: (option: T) => void; render?: ((option: T) => Slot) | undefined; empty?: Slot; class?: string | undefined }) {
  const choices = props.list.choices, active = createSelector(() => props.list.option());
  return <>
    <div id={props.list.listId} role="listbox" aria-label={props.label} aria-multiselectable={props.many || undefined} class={cls("kit-choice-list", props.class)}>
      <For each={choices()}>{(option, index) => <>
        {option.group && <Show when={choices()[index() - 1]?.group !== option.group}><div class="kit-choice-label" role="presentation">{option.group}</div></Show>}
        <div role="option" id={props.list.id(option.value)} class="kit-choice-item" aria-selected={props.chosen(option.value)} aria-disabled={option.disabled || undefined}
          data-active={active(option) || undefined} onMouseDown={event => event.preventDefault()} onClick={() => { if (!option.disabled) props.onPick(option); }}>{props.render?.(option) ?? option.label}</div></>}</For>
    </div>
    <Show when={!choices().length}><div class="kit-choice-empty" role="status">{props.empty ?? "No results"}</div></Show></>;
}
