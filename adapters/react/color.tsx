/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useRef, useState, type PointerEvent } from "react";
import { areaAt, areaKey, colorWords, hexOf, readColor, typedColor, type ColorLabels, type Hsva } from "../../src/color-model";
import { FormField, splitField, type CommonField } from "./field";
import { Popover } from "./popover";
import { cls, css, type Native } from "./presentation";
import "../../src/color.css";

export type { ColorLabels } from "../../src/color-model";
export type ColorFieldProps = Omit<Native<"input">, "type" | "value" | "children"> & CommonField & {
  value: string; onValueChange: (value: string) => void; /** Once a change is over. */ onValueCommit?: ((value: string) => void) | undefined;
  /** False: no opacity. */ alpha?: boolean | undefined; /** Colours to choose with one press. */ swatches?: readonly string[] | undefined; labels?: ColorLabels | undefined;
};
const focusFirst = (node: HTMLElement | null) => node?.setAttribute("autofocus", "");
export function ColorField(props: ColorFieldProps) {
  const [field, { value, onValueChange, onValueCommit, alpha = true, swatches, labels, onKeyDown, onChange, onBlur, ...rest }] = splitField(props);
  const [draft, setDraft] = useState<string>(), [picked, setPicked] = useState<{ from: string; color: Hsva }>();
  // The last picked colour, for the handlers that run before the next render.
  const last = useRef(value);
  const color = picked?.from === value ? picked.color : readColor(value) ?? { h: 0, s: 0, v: 0, a: 1 };
  last.current = value;
  const say = (word: keyof typeof colorWords) => labels?.[word] ?? colorWords[word], locked = !!(rest.disabled || rest.readOnly);
  const emit = (next: string) => { if (next !== last.current) { last.current = next; onValueChange(next); } };
  const pick = (next: Hsva) => { const from = hexOf(next, alpha); setPicked({ from, color: next }); emit(from); };
  const done = () => onValueCommit?.(last.current);
  const commit = () => {
    if (draft === undefined) return;
    setDraft(undefined);
    const next = typedColor(draft);
    if (next === undefined) return;
    emit(next); onValueCommit?.(next);
  };
  const drag = (event: PointerEvent<HTMLDivElement>) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(areaAt(color, event.clientX, event.clientY, event.currentTarget.getBoundingClientRect())); };
  const picker = <div className="kit-color">
    <div className="kit-color-area" role="slider" tabIndex={0} ref={focusFirst} aria-label={say("area")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(color.s)}
      aria-valuetext={`${say("saturation")} ${Math.round(color.s)}%, ${say("brightness")} ${Math.round(color.v)}%`} style={css(undefined, { "--kit-hue": color.h })}
      onPointerDown={event => { if (event.button) return; event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId); drag(event); }}
      onPointerMove={drag} onPointerUp={done}
      onKeyDown={event => { const next = areaKey(color, event.key, event.shiftKey); if (next) { event.preventDefault(); pick(next); done(); } }}>
      <i style={{ left: color.s + "%", top: 100 - color.v + "%" }}/></div>
    <input type="range" className="kit-color-hue" aria-label={say("hue")} min={0} max={359} value={Math.round(color.h)} onChange={event => pick({ ...color, h: event.currentTarget.valueAsNumber })} onPointerUp={done} onKeyUp={done}/>
    {alpha && <input type="range" className="kit-color-alpha" aria-label={say("opacity")} min={0} max={100} value={Math.round(color.a * 100)} aria-valuetext={Math.round(color.a * 100) + "%"} style={css(undefined, { "--kit-color": hexOf(color, false) })}
      onChange={event => pick({ ...color, a: event.currentTarget.valueAsNumber / 100 })} onPointerUp={done} onKeyUp={done}/>}
    {swatches && <div className="kit-color-swatches">{swatches.map(swatch => <button key={swatch} type="button" className="kit-color-swatch" aria-label={swatch} aria-pressed={swatch === value} style={css(undefined, { "--kit-color": swatch })}
      onClick={() => { emit(swatch); onValueCommit?.(swatch); }}/>)}</div>}
  </div>;
  return <div className="kit-color-field">
    <FormField {...field}>{state => <>
      <Popover label={say("picker")} align="start" trigger={trigger => <button {...trigger} type="button" className="kit-color-swatch" aria-label={say("pick")} disabled={locked} style={css(undefined, { "--kit-color": value ? hexOf(color, alpha) : "transparent" })}/>}>{picker}</Popover>
      <input autoComplete="off" spellCheck={false} {...rest} {...state} type="text" className={cls("kit-color-text", rest.className)} value={draft ?? value}
        onChange={event => { onChange?.(event); setDraft(event.currentTarget.value); }} onBlur={event => { onBlur?.(event); commit(); }}
        onKeyDown={event => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.nativeEvent.isComposing) return;
          if (event.key === "Enter") commit();
          else if (event.key === "Escape" && draft !== undefined) { event.preventDefault(); event.stopPropagation(); setDraft(undefined); }
        }}/></>}</FormField>
  </div>;
}
