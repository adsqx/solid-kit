/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { Fragment, useId, useLayoutEffect, useMemo, useState } from "react";
import type { Slot } from "./presentation";
import "../../src/list.css";

export type ListOption = { value: string; label: string; /** Options of one name stand together under it. */ group?: string | undefined; disabled?: boolean | undefined };
/** Text as people type it: no case, no accents. */
export const normalized = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase().replaceAll("ł", "l");
export function useOptions<T extends ListOption>(choices: readonly T[], first = false) {
  const base = useId(), [active, setActive] = useState<string>();
  const id = (value: string) => base + "-option-" + encodeURIComponent(value);
  const { groups, enabled } = useMemo(() => {
    const grouped = new Map<string | undefined, T[]>();
    for (const item of choices) {
      const row = grouped.get(item.group);
      if (row) row.push(item); else grouped.set(item.group, [item]);
    }
    const groups = [...grouped];
    return { groups, enabled: groups.flatMap(([, items]) => items.filter(item => !item.disabled)) };
  }, [choices]);
  const option = enabled.find(item => item.value === active) ?? (first ? enabled[0] : undefined);
  const activeId = option && id(option.value);
  useLayoutEffect(() => {
    if (activeId && active !== undefined) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
  }, [active, activeId]);
  function move(delta: number, reset = false) {
    const at = reset || !option ? -1 : enabled.indexOf(option);
    const index = at < 0 ? (delta > 0 ? 0 : enabled.length - 1) : (at + delta + enabled.length) % enabled.length;
    setActive(enabled[index]?.value);
  }
  return { groups, enabled, id, listId: base + "-list", option, setActive, activeId, move };
}
export function Options<T extends ListOption>({ list, label, chosen, many, onPick, render, empty }: {
  list: ReturnType<typeof useOptions<T>>; label: string; chosen: (value: string) => boolean; many?: boolean | undefined;
  onPick: (option: T) => void; render?: ((option: T) => Slot) | undefined; empty?: Slot;
}) {
  const { groups, id, listId, option } = list;
  return <>
    <div id={listId} role="listbox" aria-label={label} aria-multiselectable={many || undefined} className="kit-choice-list" onMouseDown={event => event.preventDefault()}>
      {groups.map(([name, items]) => {
        const title = listId + "-group-" + encodeURIComponent(name ?? "");
        const rows = items.map(item => <div key={item.value} role="option" id={id(item.value)} className="kit-choice-item" aria-selected={chosen(item.value)}
          aria-disabled={item.disabled || undefined} data-active={option === item || undefined} onClick={() => { if (!item.disabled) onPick(item); }}>
          {render?.(item) ?? item.label}
        </div>);
        return name ? <div key={name} role="group" aria-labelledby={title}><div className="kit-choice-label" id={title} aria-hidden="true">{name}</div>{rows}</div>
          : <Fragment key="">{rows}</Fragment>;
      })}
    </div>
    {!groups.length && <div className="kit-choice-empty" role="status">{empty ?? "No results"}</div>}
  </>;
}
