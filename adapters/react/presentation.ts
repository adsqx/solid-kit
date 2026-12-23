import { Fragment, isValidElement, useCallback, useLayoutEffect, useRef, type ComponentPropsWithRef, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode, type Ref } from "react";

export type Slot = ReactNode;
export type Data = { [name: `data-${string}`]: string | number | boolean | undefined };
export type Style = CSSProperties & { [name: `--${string}`]: string | number | undefined };
export type Look = { className?: string | undefined; style?: Style | undefined };
export type Part<T extends HTMLElement> = HTMLAttributes<T> & Data & Look & { ref?: Ref<T> | undefined };
export type Native<C extends ElementType> = ComponentPropsWithRef<C> & Data & Look;
export type As<C extends ElementType, Own> = Own & { as?: C | undefined } & Omit<Native<C>, keyof Own | "as">;
export const cls = (base: string, extra?: string) => extra ? base + " " + extra : base;
export function part<P extends Look>(base: string, given?: P) {
  return { ...given, className: cls(base, given?.className) };
}
export function has(value: Slot): boolean {
  if (Array.isArray(value)) return value.some(has);
  if (isValidElement<{ children?: Slot }>(value) && value.type === Fragment) return has(value.props.children);
  return value === 0 || value === 0n || !!value && value !== true;
}
export function css(style: Style | undefined, extra: Style): Style {
  return style ? { ...style, ...extra } : extra;
}
/** Forward callback (including React 19 cleanup) or object refs without detaching on each render. */
export function useElement<T extends HTMLElement>(ref?: Ref<T>) {
  const local = useRef<T | null>(null);
  const connect = useCallback((node: T | null) => {
    local.current = node;
    if (typeof ref === "function") {
      const cleanup = ref(node);
      if (cleanup) return () => { local.current = null; cleanup(); };
    } else if (ref) ref.current = node;
    return undefined;
  }, [ref]);
  return [local, connect] as const;
}
/** Event listeners registered once read only props from the last committed render. */
export function useCurrent<T>(value: T) {
  const latest = useRef(value);
  useLayoutEffect(() => { latest.current = value; });
  return latest;
}
