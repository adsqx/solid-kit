// One out of a wall of cards: tracks, plans, ways of delivery. Native radio buttons, so arrows, forms and readers just work.
import { Show, createUniqueId } from "solid-js";
import { Each } from "./each";
import { give, root, type Part, type Slot } from "./presentation";
import "./card.css";
import "./tiles.css";

export type Tile<T extends string> = { value: T; label: Slot; eyebrow?: Slot; hint?: Slot; media?: Slot; disabled?: boolean | undefined };
export function Tiles<T extends string>(props: Omit<Part<HTMLDivElement>, "onChange" | "children"> & { label: string; options: readonly Tile<T>[]; value: T | undefined; onChange: (value: T) => void; name?: string | undefined; disabled?: boolean | undefined }) {
  const generated = createUniqueId(), attrs = root(props, ["label", "options", "value", "onChange", "name", "disabled", "ref"], "kit-tiles");
  let host!: HTMLDivElement;
  // The browser has already moved the mark: when the page keeps the old value, it goes back.
  const change = (value: T) => { props.onChange(value); for (const input of host.querySelectorAll<HTMLInputElement>(".kit-tile > input")) input.checked = input.value === props.value; };
  return <div role="radiogroup" aria-label={props.label} {...attrs} ref={element => { host = element; give(props.ref, element); }}><Each of={props.options} by={option => option.value}>{option => <label class="kit-tile">
    <input type="radio" name={props.name ?? generated} value={option().value} checked={props.value === option().value} disabled={props.disabled || option().disabled} onChange={() => change(option().value)}/>
    <Show when={option().media}>{media => <span class="kit-tile-media">{media()}</span>}</Show><Show when={option().eyebrow}>{words => <span class="kit-eyebrow">{words()}</span>}</Show><strong>{option().label}</strong><Show when={option().hint}>{words => <small>{words()}</small>}</Show>
  </label>}</Each></div>;
}
