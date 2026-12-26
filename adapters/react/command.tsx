/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useMemo, useState } from "react";
import { Dialog, type DialogProps } from "./dialog";
import { InputGroup } from "./field";
import { SearchIcon } from "./icons";
import { Options, useOptions, normalized, type ListOption } from "./list";
import { cls, part, type Part, type Slot } from "./presentation";
import { Kbd } from "./values";

export type CommandItem = ListOption & { onSelect?: (() => void) | undefined; icon?: Slot; /** Keys that do the same. */ keys?: string | undefined; /** More words to find it by. */ words?: string | undefined };
type CommandList = {
  label: string; items: readonly CommandItem[]; placeholder?: string | undefined; empty?: Slot; footer?: Slot; onSelect?: ((item: CommandItem) => void) | undefined; renderItem?: ((item: CommandItem) => Slot) | undefined;
  /** The words typed so far, to ask a server for `items`: what it answers is shown as it is. */ onQuery?: ((query: string) => void) | undefined;
};
export type CommandProps = Omit<Part<HTMLDivElement>, "children" | "onSelect"> & CommandList & { /** In a window the field takes the focus. */ autoFocus?: boolean | undefined };
/** How well a name fits what was typed: the start of a word is best, then a piece of it, then the letters in order. 0: no. */
function fit(name: string, query: string) {
  const at = name.indexOf(query);
  if (at >= 0) return at === 0 || name[at - 1] === " " ? 3 : 2;
  let from = 0;
  for (const letter of query) { from = name.indexOf(letter, from) + 1; if (!from) return 0; }
  return 1;
}
export function Command({ label, items, placeholder, empty, footer, onSelect, renderItem, onQuery, autoFocus, ...rest }: CommandProps) {
  const [query, setQuery] = useState("");
  const names = useMemo(() => onQuery ? [] : items.map(item => normalized(item.label + " " + (item.words ?? ""))), [items, onQuery]);
  const choices = useMemo(() => {
    const text = normalized(query.trim());
    if (!text || onQuery) return items;
    const scored = items.map((item, index) => ({ item, score: fit(names[index]!, text) })).filter(row => row.score);
    const best = new Map<string | undefined, number>();
    for (const { item, score } of scored) best.set(item.group, Math.max(best.get(item.group) ?? 0, score));
    const order = new Map([...best].sort((a, b) => b[1] - a[1]).map(([group], index) => [group, index]));
    return scored.sort((a, b) => order.get(a.item.group)! - order.get(b.item.group)! || b.score - a.score).map(row => row.item);
  }, [items, names, query, onQuery]);
  const list = useOptions(choices, true);
  function pick(item: CommandItem) { onSelect?.(item); item.onSelect?.(); }
  return <div {...part("kit-command", rest)}>
    <InputGroup role="presentation" icon={<SearchIcon/>}><input type="text" role="combobox" aria-label={label} aria-expanded="true" aria-controls={list.listId}
      aria-autocomplete="list" autoComplete="off" spellCheck={false} autoFocus={autoFocus} data-autofocus={autoFocus || undefined}
      aria-activedescendant={list.activeId} placeholder={placeholder ?? label} value={query}
      onChange={event => { setQuery(event.currentTarget.value); list.setActive(undefined); onQuery?.(event.currentTarget.value); }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (step) { event.preventDefault(); list.move(step); }
        else if (event.key === "Enter" && list.option) { event.preventDefault(); pick(list.option); }
      }}/></InputGroup>
    <Options list={list} label={label} chosen={() => false} onPick={pick} empty={empty}
      render={item => renderItem?.(item) ?? <>{item.icon}<span>{item.label}</span>{item.keys && <Kbd>{item.keys}</Kbd>}</>}/>
    {footer}
  </div>;
}
export function CommandDialog({ label, items, placeholder, empty, footer, onSelect, renderItem, onQuery, className, ...box }: Omit<DialogProps, "title" | "children" | "onSelect" | "onClose" | keyof CommandList> & CommandList & { onClose: () => void }) {
  return <Dialog outside {...box} className={cls("kit-command-dialog", className)} title={label}>
    <Command autoFocus {...{ label, items, placeholder, empty, footer, renderItem, onQuery }} onSelect={item => { box.onClose(); onSelect?.(item); }}/>
  </Dialog>;
}
