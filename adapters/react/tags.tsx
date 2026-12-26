/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useRef, useState } from "react";
import { addTags } from "../../src/tags-model";
import { FormField, splitField, type CommonField } from "./field";
import { type Native } from "./presentation";
import "../../src/badge.css";
import "../../src/tags.css";

export type TagsInputProps = Omit<Native<"input">, "type" | "value" | "children" | "accept" | "max"> & CommonField & {
  value: readonly string[]; onValueChange: (value: string[]) => void; /** Most tags it takes. */ max?: number | undefined;
  /** Which words may be tags: `text => text.includes("@")`. */ accept?: ((tag: string) => boolean) | undefined; removeLabel?: string | undefined;
};
export function TagsInput(props: TagsInputProps) {
  const [field, { value, onValueChange, max, accept, removeLabel = "Remove", name, onChange, onKeyDown, onPaste, onBlur, ...rest }] = splitField(props);
  const [draft, setDraft] = useState(""), input = useRef<HTMLInputElement>(null);
  const locked = !!(rest.disabled || rest.readOnly);
  const add = (text: string) => {
    const made = addTags(value, text, { max, accept });
    setDraft(made.left);
    if (made.changed) onValueChange(made.tags);
  };
  const remove = (tag: string) => { onValueChange(value.filter(other => other !== tag)); input.current?.focus(); };
  return <div className="kit-tags">
    <FormField {...field}>{state => <>
      {value.map(tag => <span key={tag} className="kit-chip kit-badge">{tag}
        <button type="button" disabled={locked} aria-label={`${removeLabel} ${tag}`} onClick={() => remove(tag)}>×</button></span>)}
      {name && value.map(tag => <input key={tag} type="hidden" name={name} value={tag} disabled={rest.disabled}/>)}
      <input autoComplete="off" {...rest} {...state} type="text" value={draft} ref={input}
        onChange={event => { onChange?.(event); const text = event.currentTarget.value; if (/[,;\n]/.test(text)) add(text); else setDraft(text); }}
        onPaste={event => { onPaste?.(event); const text = event.clipboardData.getData("text");
          if (!event.defaultPrevented && !locked && /[,;\n\t]/.test(text)) { event.preventDefault(); add(draft + text); } }}
        onBlur={event => { onBlur?.(event); if (draft.trim()) add(draft); }}
        onKeyDown={event => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.nativeEvent.isComposing || locked) return;
          if (event.key === "Enter" && draft.trim()) { event.preventDefault(); add(draft); }
          else if (event.key === "Backspace" && !draft && value.length) { event.preventDefault(); remove(value[value.length - 1]!); }
        }}/></>}</FormField>
  </div>;
}
