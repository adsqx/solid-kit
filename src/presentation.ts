import { mergeProps, type JSX } from "solid-js";

export type Part<T extends Element> = JSX.HTMLAttributes<T>;

/** CSS hooks are additive: styling a part won't remove its built-in class. */
export function part<A extends { class?: string }>(builtIn: string, attrs: () => A | undefined) {
  const values = mergeProps(() => attrs() ?? ({} as A));
  return mergeProps(values, {
    get class() { return [builtIn, values.class].filter(Boolean).join(" "); },
  });
}

export function styleWith(style: string | JSX.CSSProperties | undefined, name: string, value: string) {
  return typeof style === "string" ? `${style};${name}:${value}` : { ...style, [name]: value };
}
