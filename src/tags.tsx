// Several short words typed one by one: tags, e-mail addresses, keywords. Enter or a comma adds, a paste adds all.
import { For, createSignal, splitProps, type JSX } from "#solid";
import { FormField, fieldProps, type CommonField } from "./field";
import { give, invoke } from "./presentation";
import { addTags } from "./tags-model";
import "./badge.css";
import "./tags.css";

export type TagsInputProps = Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "children" | "accept" | "max"> & CommonField & {
  value: readonly string[]; onValueChange: (value: string[]) => void; /** Most tags it takes. */ max?: number | undefined;
  /** Which words may be tags: `text => text.includes("@")`. */ accept?: ((tag: string) => boolean) | undefined; removeLabel?: string | undefined;
};
export function TagsInput(props: TagsInputProps) {
  const [field, own, rest] = splitProps(props, fieldProps, ["value", "onValueChange", "max", "accept", "removeLabel", "name", "onKeyDown", "onPaste", "onBlur", "ref"]);
  const [draft, setDraft] = createSignal("");
  let input!: HTMLInputElement;
  const locked = () => !!(rest.disabled || rest.readonly || (rest as { readOnly?: boolean }).readOnly);
  const add = (text: string) => {
    const made = addTags(own.value, text, own);
    setDraft(made.left);
    if (made.changed) own.onValueChange(made.tags);
  };
  const remove = (tag: string) => { own.onValueChange(own.value.filter(other => other !== tag)); input.focus(); };
  return <div class="kit-tags">
    <FormField {...field}>{state => <>
      <For each={own.value}>{tag => <span class="kit-chip kit-badge">{tag}
        <button type="button" disabled={locked()} aria-label={`${own.removeLabel ?? "Remove"} ${tag}`} onClick={() => remove(tag)}>×</button></span>}</For>
      {own.name && <For each={own.value}>{tag => <input type="hidden" name={own.name} value={tag} disabled={rest.disabled}/>}</For>}
      <input autocomplete="off" {...rest} {...state} type="text" class={rest.class} value={draft()} ref={element => { input = element; give(own.ref, element); }}
        onInput={event => { const text = event.currentTarget.value; if (/[,;\n]/.test(text)) add(text); else setDraft(text); }}
        onPaste={event => { invoke(own.onPaste as JSX.EventHandlerUnion<HTMLInputElement, ClipboardEvent>, event); const text = event.clipboardData?.getData("text") ?? "";
          if (!event.defaultPrevented && !locked() && /[,;\n\t]/.test(text)) { event.preventDefault(); add(draft() + text); } }}
        onBlur={event => { invoke(own.onBlur as JSX.EventHandlerUnion<HTMLInputElement, FocusEvent>, event); if (draft().trim()) add(draft()); }}
        onKeyDown={event => {
          invoke(own.onKeyDown as JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent>, event);
          if (event.defaultPrevented || event.isComposing || locked()) return;
          if (event.key === "Enter" && draft().trim()) { event.preventDefault(); add(draft()); }
          else if (event.key === "Backspace" && !draft() && own.value.length) { event.preventDefault(); remove(own.value[own.value.length - 1]!); }
        }}/></>}</FormField>
  </div>;
}
