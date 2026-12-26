// Choosing from a list with the keyboard, once for Select, Combobox and Command: the focus stays in the control and
// aria-activedescendant names the row it is on.
import { Show, createMemo, createSelector, createSignal, createUniqueId, flag, type Accessor } from "#solid";
import { Each } from "./each";
import { cls, type Slot } from "./presentation";
import "./list.css";

export type ListOption = { value: string; label: string; /** Options of one name stand together under it. */ group?: string | undefined; disabled?: boolean | undefined };
/** Text as people type it: no case, no accents. */
export const normalized = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase().replaceAll("ł", "l");

export type OptionList<T extends ListOption> = ReturnType<typeof createOptions<T>>;
export function createOptions<T extends ListOption>(choices: Accessor<readonly T[]>, base: string) {
  const [active, setActive] = createSignal<string>(), id = (value: string) => base + "-option-" + encodeURIComponent(value);
  const option: Accessor<T | undefined> = createMemo(() => { const value = active(); return value === undefined ? undefined : choices().find(item => item.value === value && !item.disabled); });
  const groups = createMemo(() => {
    const all = new Map<string | undefined, T[]>();
    for (const item of choices()) { const same = all.get(item.group); if (same) same.push(item); else all.set(item.group, [item]); }
    return [...all];
  });
  return {
    groups, id, listId: base + "-list", option, setActive,
    activeId: () => { const now = option(); return now && id(now.value); },
    /** By steps from the row it is on; with none, from the end the step comes from. */
    move(delta: number) {
      const open = groups().flatMap(([, items]) => items).filter(item => !item.disabled), at = open.findIndex(item => item.value === active());
      const next = open[at < 0 ? (delta > 0 ? 0 : open.length - 1) : (at + delta + open.length) % open.length];
      setActive(next?.value);
      if (next) queueMicrotask(() => document.getElementById(id(next.value))?.scrollIntoView({ block: "nearest" }));
    },
  };
}

export function Options<T extends ListOption>(props: { list: OptionList<T>; label: string; chosen: (value: string) => boolean; many?: boolean | undefined; onPick: (option: T) => void; render?: ((option: T) => Slot) | undefined; empty?: Slot; class?: string | undefined }) {
  const { groups, id, listId } = props.list, active = createSelector(() => props.list.option()?.value);
  const rows = (of: Accessor<readonly T[]>) => <Each of={of()} by={option => option.value}>{option =>
    <div role="option" id={id(option().value)} class="kit-choice-item" aria-selected={flag(props.chosen(option().value))} aria-disabled={flag(option().disabled || undefined)} data-active={active(option().value) || undefined}
      onClick={() => { if (!option().disabled) props.onPick(option()); }}>{props.render?.(option()) ?? option().label}</div>}</Each>;
  // A press in the list leaves the focus in the control.
  return <>
    <div id={listId} role="listbox" aria-label={props.label} aria-multiselectable={flag(props.many || undefined)} class={cls("kit-choice-list", props.class)} onMouseDown={event => event.preventDefault()}>
      <Each of={groups()} by={([name]) => name ?? ""}>{group => {
        const [name] = group(), items = () => group()[1], title = createUniqueId();
        return name ? <div role="group" aria-labelledby={title}><div class="kit-choice-label" id={title} aria-hidden="true">{name}</div>{rows(items)}</div> : rows(items);
      }}</Each>
    </div>
    <Show when={!groups().length}><div class="kit-choice-empty" role="status">{props.empty ?? "No results"}</div></Show></>;
}
