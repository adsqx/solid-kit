import { createUniqueId, Show, splitProps, type JSX } from "solid-js";

/** Native text entry with an associated label, optional hint and validation error.
 * Native input props, ref, class and style go to the input; rootClass styles the field. */
export type TextFieldProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "type" | "children"
> & {
  type?: "text" | "search" | "email" | "tel" | "url" | "password";
  label: string;
  hint?: string;
  error?: string;
  rootClass?: string;
};
export function TextField(props: TextFieldProps) {
  const [field, input] = splitProps(props, [
    "label",
    "hint",
    "error",
    "id",
    "type",
    "rootClass",
    "aria-describedby",
    "aria-invalid",
  ]);
  const generated = createUniqueId(),
    id = () => field.id ?? "kit-input-" + generated;
  const descriptions = () =>
    [
      field["aria-describedby"],
      field.hint && id() + "-hint",
      field.error && id() + "-error",
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <div class={["kit-field", field.rootClass].filter(Boolean).join(" ")}>
      <label class="kit-field-label" for={id()}>
        {field.label}
      </label>
      <div class="kit-field-box">
        <input
          {...input}
          type={field.type ?? "text"}
          id={id()}
          aria-invalid={field.error ? true : field["aria-invalid"]}
          aria-describedby={descriptions()}
        />
      </div>
      <Show when={field.hint}>
        <span id={id() + "-hint"} class="kit-field-hint">
          {field.hint}
        </span>
      </Show>
      <Show when={field.error}>
        <span id={id() + "-error"} class="kit-field-hint" data-tone="down">
          {field.error}
        </span>
      </Show>
    </div>
  );
}
