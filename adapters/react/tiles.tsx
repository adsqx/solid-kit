/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useId } from "react";
import { has, part, type Part, type Slot } from "./presentation";
import "../../src/card.css";
import "../../src/tiles.css";

export type Tile<T extends string> = { value: T; label: Slot; eyebrow?: Slot; hint?: Slot; media?: Slot; disabled?: boolean | undefined };
/** One out of a wall of cards: tracks, plans, ways of delivery. Native radio buttons, so arrows, forms and readers just work. */
export function Tiles<T extends string>({ label, options, value, onChange, name, disabled, ...rest }: Omit<Part<HTMLDivElement>, "onChange" | "children"> & {
  label: string; options: readonly Tile<T>[]; value: T | undefined; onChange: (value: T) => void; name?: string | undefined; disabled?: boolean | undefined;
}) {
  const generated = useId();
  return <div role="radiogroup" aria-label={label} {...part("kit-tiles", rest)}>{options.map(item => <label key={item.value} className="kit-tile">
    <input type="radio" name={name ?? generated} value={item.value} checked={value === item.value} disabled={disabled || item.disabled} onChange={() => onChange(item.value)}/>
    {has(item.media) && <span className="kit-tile-media">{item.media}</span>}{has(item.eyebrow) && <span className="kit-eyebrow">{item.eyebrow}</span>}<strong>{item.label}</strong>{has(item.hint) && <small>{item.hint}</small>}
  </label>)}</div>;
}
