import { Show, createMemo, createSignal, createUniqueId, splitProps } from "solid-js";
import { Dialog, type DialogProps } from "./dialog";
import { InputGroup } from "./field";
import { SearchIcon } from "./icons";
import { Options, createOptions, normalized, type ListOption } from "./list";
import { root, type Part, type Slot } from "./presentation";
import { Kbd } from "./values";

export type CommandItem = ListOption & { onSelect?: (() => void) | undefined; icon?: Slot; /** Keys that do the same. */ keys?: string | undefined; /** More words to find it by. */ words?: string | undefined };
type CommandList = {
  label: string; items: readonly CommandItem[]; placeholder?: string | undefined; empty?: Slot; footer?: Slot; onSelect?: ((item: CommandItem) => void) | undefined; renderItem?: ((item: CommandItem) => Slot) | undefined;
  /** The words typed so far, to ask a server for `items`: what it answers is shown as it is. */ onQuery?: ((query: string) => void) | undefined;
};
export type CommandProps = Omit<Part<HTMLDivElement>, "children" | "onSelect"> & CommandList & { /** In a window the field takes the focus. */ autofocus?: boolean | undefined };
/** How well a name fits what was typed: the start of a word is best, then a piece of it, then the letters in order. 0: no. */
function fit(name: string, query: string) {
  const at = name.indexOf(query);
  if (at >= 0) return at === 0 || name[at - 1] === " " ? 3 : 2;
  let from = 0;
  for (const letter of query) { from = name.indexOf(letter, from) + 1; if (!from) return 0; }
  return 1;
}
/** Search field with a list under it: every page and action by name. */
export function Command(props: CommandProps) {
  const [own, rest] = splitProps(props, ["label", "items", "placeholder", "empty", "footer", "onSelect", "renderItem", "onQuery", "autofocus"]), attrs = root("kit-command", rest);
  const [query, setQuery] = createSignal(""), names = createMemo(() => own.onQuery ? [] : own.items.map(item => normalized(item.label + " " + (item.words ?? ""))));
  const choices = createMemo(() => {
    const text = normalized(query().trim());
    if (!text || own.onQuery) return own.items;
    const scored = own.items.map((item, index) => ({ item, score: fit(names()[index]!, text) })).filter(row => row.score);
    // Groups stay together, in the order of their best row.
    const best = new Map<string | undefined, number>();
    for (const { item, score } of scored) best.set(item.group, Math.max(best.get(item.group) ?? 0, score));
    const order = [...best].sort((a, b) => b[1] - a[1]).map(([group]) => group);
    return scored.sort((a, b) => order.indexOf(a.item.group) - order.indexOf(b.item.group) || b.score - a.score).map(row => row.item);
  });
  const list = createOptions(choices, "kit-command-" + createUniqueId()), pick = (item: CommandItem) => { own.onSelect?.(item); item.onSelect?.(); };  // the window closes first: what the item opens or focuses then stays
  // Enter takes the first row until the arrows say another.
  const current = () => list.option() ?? choices().find(item => !item.disabled);
  const view = { ...list, option: current };
  return <div {...attrs}>
    <InputGroup icon={<SearchIcon/>}><input type="text" role="combobox" aria-label={own.label} aria-expanded="true" aria-controls={list.listId} aria-autocomplete="list" autocomplete="off" spellcheck={false} autofocus={own.autofocus}
      aria-activedescendant={current() && list.id(current()!.value)} placeholder={own.placeholder ?? own.label} value={query()}
      onInput={event => { setQuery(event.currentTarget.value); list.setActive(undefined); own.onQuery?.(event.currentTarget.value); }}
      onKeyDown={event => {
        if (event.isComposing) return;
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key], now = current();
        if (step) { event.preventDefault(); if (now) list.setActive(now.value); list.move(step); }
        else if (event.key === "Enter" && now) { event.preventDefault(); pick(now); }
      }}/></InputGroup>
    <Options list={view} label={own.label} chosen={() => false} onPick={pick} empty={own.empty}
      render={item => own.renderItem?.(item) ?? <>{item.icon}<span>{item.label}</span><Show when={item.keys}><Kbd>{item.keys}</Kbd></Show></>}/>
    {own.footer}
  </div>;
}
/** The same in a window; choosing closes it. Bind your own keys to `open`. */
export function CommandDialog(props: Omit<DialogProps, "title" | "children" | "onSelect" | "onClose" | keyof CommandList> & CommandList & { onClose: () => void }) {
  const [command, box] = splitProps(props, ["label", "items", "placeholder", "empty", "footer", "onSelect", "renderItem", "onQuery"]), attrs = root("kit-command-dialog", box);
  return <Dialog outside {...attrs} title={command.label}>
    <Command autofocus {...command} onSelect={item => { props.onClose(); command.onSelect?.(item); }}/></Dialog>;
}
