// A colour: typed in any form CSS knows, or picked from a square with sliders for hue and opacity.
import { For, Show, createMemo, createSignal, flag, splitProps, type JSX } from "#solid";
import { areaAt, areaKey, colorWords, hexOf, readColor, typedColor, type ColorLabels, type Hsva } from "./color-model";
import { FormField, fieldProps, type CommonField } from "./field";
import { Popover } from "./popover";
import { cls, give, invoke } from "./presentation";
import "./color.css";

export type { ColorLabels } from "./color-model";
export type ColorFieldProps = Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "children"> & CommonField & {
  value: string; onValueChange: (value: string) => void; /** Once a change is over. */ onValueCommit?: ((value: string) => void) | undefined;
  /** False: no opacity. */ alpha?: boolean | undefined; /** Colours to choose with one press. */ swatches?: readonly string[] | undefined; labels?: ColorLabels | undefined;
};
export function ColorField(props: ColorFieldProps) {
  const [field, own, rest] = splitProps(props, fieldProps, ["value", "onValueChange", "onValueCommit", "alpha", "swatches", "labels", "onKeyDown", "onInput", "onBlur", "ref"]);
  const [draft, setDraft] = createSignal<string>(), [picked, setPicked] = createSignal<{ from: string; color: Hsva }>();
  const color = createMemo(() => { const kept = picked(); return kept?.from === own.value ? kept.color : readColor(own.value) ?? { h: 0, s: 0, v: 0, a: 1 }; });
  const say = (word: keyof typeof colorWords) => own.labels?.[word] ?? colorWords[word], locked = () => !!(rest.disabled || rest.readonly || (rest as { readOnly?: boolean }).readOnly);
  const emit = (value: string) => { if (value !== own.value) own.onValueChange(value); };
  const pick = (next: Hsva) => { const from = hexOf(next, own.alpha !== false); setPicked({ from, color: next }); emit(from); };
  const done = () => own.onValueCommit?.(own.value);
  const commit = () => {
    const typed = draft();
    if (typed === undefined) return;
    setDraft(undefined);
    const value = typedColor(typed);
    if (value === undefined) return;
    emit(value); own.onValueCommit?.(value);
  };
  const shown = () => own.value ? hexOf(color(), own.alpha !== false) : "transparent";
  const drag = (event: PointerEvent & { currentTarget: HTMLDivElement }) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(areaAt(color(), event.clientX, event.clientY, event.currentTarget.getBoundingClientRect())); };
  const picker = () => <div class="kit-color">
    <div class="kit-color-area" role="slider" tabindex="0" autofocus aria-label={say("area")} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(color().s)}
      aria-valuetext={`${say("saturation")} ${Math.round(color().s)}%, ${say("brightness")} ${Math.round(color().v)}%`} style={{ "--kit-hue": color().h }}
      onPointerDown={event => { if (event.button) return; event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId); drag(event); }}
      onPointerMove={drag} onPointerUp={done}
      onKeyDown={event => { const next = areaKey(color(), event.key, event.shiftKey); if (next) { event.preventDefault(); pick(next); done(); } }}>
      <i style={{ left: color().s + "%", top: 100 - color().v + "%" }}/></div>
    <input type="range" class="kit-color-hue" aria-label={say("hue")} min="0" max="359" value={Math.round(color().h)} onInput={event => pick({ ...color(), h: event.currentTarget.valueAsNumber })} onChange={done}/>
    <Show when={own.alpha !== false}><input type="range" class="kit-color-alpha" aria-label={say("opacity")} min="0" max="100" value={Math.round(color().a * 100)} aria-valuetext={Math.round(color().a * 100) + "%"} style={{ "--kit-color": hexOf(color(), false) }}
      onInput={event => pick({ ...color(), a: event.currentTarget.valueAsNumber / 100 })} onChange={done}/></Show>
    <Show when={own.swatches}><div class="kit-color-swatches"><For each={own.swatches}>{swatch => <button type="button" class="kit-color-swatch" aria-label={swatch} aria-pressed={flag(swatch === own.value)} style={{ "--kit-color": swatch }}
      onClick={() => { emit(swatch); own.onValueCommit?.(swatch); }}/>}</For></div></Show>
  </div>;
  return <div class="kit-color-field">
    <FormField {...field}>{state => <>
      <Popover label={say("picker")} align="start" trigger={trigger => <button {...trigger} type="button" class="kit-color-swatch" aria-label={say("pick")} disabled={locked()} style={{ "--kit-color": shown() }}/>}>{picker()}</Popover>
      <input autocomplete="off" spellcheck={false} {...rest} {...state} type="text" class={cls("kit-color-text", rest.class)} value={draft() ?? own.value} ref={element => give(own.ref, element)}
        onInput={event => { invoke(own.onInput as JSX.EventHandlerUnion<HTMLInputElement, InputEvent>, event); setDraft(event.currentTarget.value); }}
        onBlur={event => { invoke(own.onBlur as JSX.EventHandlerUnion<HTMLInputElement, FocusEvent>, event); commit(); }}
        onKeyDown={event => {
          invoke(own.onKeyDown as JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent>, event);
          if (event.defaultPrevented || event.isComposing) return;
          if (event.key === "Enter") commit();
          else if (event.key === "Escape" && draft() !== undefined) { event.preventDefault(); event.stopPropagation(); setDraft(undefined); }
        }}/></>}</FormField>
  </div>;
}
