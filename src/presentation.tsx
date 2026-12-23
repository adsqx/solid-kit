// What every block shares: attributes that add to the built-in ones, and slots that are built once.
import { $PROXY, Show, createMemo, mergeProps, type Accessor, type ComponentProps, type JSX, type ValidComponent } from "solid-js";

export type Slot = JSX.Element;
/** `data-*` may be given in an object too, not only as an attribute in JSX. */
export type Data = { [name: `data-${string}`]: string | number | boolean | undefined };
export type Part<T extends Element> = JSX.HTMLAttributes<T> & Data;
export type Look = { class?: string | undefined; classList?: Record<string, boolean | undefined> | undefined; style?: JSX.CSSProperties | undefined };

/** `as` takes any element or component, a router's link for one, and then the block takes its attributes too. */
export type As<C extends ValidComponent, Own> = Own & { as?: C | ((props: any) => JSX.Element) | undefined } & Omit<ComponentProps<C>, keyof Own | "as">;

export const cls = (base: string, extra?: string) => extra ? base + " " + extra : base;
const own = Object.getOwnPropertyDescriptor;
const plain = (value: object) => !($PROXY in value);

/** The attributes of a block's root: the rest that splitProps made for this block, with the built-in class in front.
 * Keep the result in a constant and spread that: a call inside {...} makes Solid build a proxy for every element. */
export function root<A extends object>(builtIn: string, rest: A): A & { class?: string | undefined } {
  const given = own(rest, "class");
  // Merged props come as a proxy, or, while a server renders, with getters that cannot be replaced.
  if (!plain(rest) || given && !given.configurable) return mergeProps(rest, { get class() { return cls(builtIn, (rest as { class?: string | undefined }).class); } }) as A & { class?: string | undefined };
  if (given?.get) { const read = given.get; Object.defineProperty(rest, "class", { get: () => cls(builtIn, read()), enumerable: true, configurable: true }); }
  else (rest as { class?: string | undefined }).class = cls(builtIn, given?.value);
  return rest;
}

/** A prop that holds attributes for an inner element (`triggerProps`). Constant when the page wrote constants; when there is
 * a signal inside, every attribute is read again as it changes. */
export function bag<P extends object, K extends keyof P>(props: P, key: K): NonNullable<P[K]> {
  const given = own(props, key);
  if (!given && plain(props)) return {} as NonNullable<P[K]>;
  if (given && "value" in given) return (given.value ?? {}) as NonNullable<P[K]>;
  return mergeProps(() => (props[key] ?? {}) as object) as NonNullable<P[K]>;
}

type Parts<P> = P extends { parts?: infer A | undefined } ? NonNullable<A> : never;
/** Attributes of a named inner element (`parts.title`). Styling a part adds to its built-in class; a part
 * nobody touches costs one constant object. */
export function part<P extends { parts?: object | undefined }, K extends keyof Parts<P>>(builtIn: string, props: P, name: K): NonNullable<Parts<P>[K]> {
  type Attrs = { class?: string | undefined };
  type Result = NonNullable<Parts<P>[K]>;
  const given = own(props, "parts"), fixed = !given || "value" in given && (!given.value || plain(given.value));
  if (fixed) {
    const attrs = given?.value?.[name as string] as Attrs | undefined;
    if (!attrs) return { class: builtIn || undefined } as unknown as Result;
    return mergeProps(attrs, { get class() { return cls(builtIn, attrs.class); } }) as unknown as Result;
  }
  const live = mergeProps(() => ((props.parts as Record<string, Attrs> | undefined)?.[name as string] ?? {}) as Attrs);
  return mergeProps(live, { get class() { return cls(builtIn, live.class); } }) as unknown as Result;
}

/** Anything to show? 0 is a value, an empty list or `false` is not. */
export const has = (value: unknown): boolean => value === 0 || (Array.isArray(value) ? value.some(has) : Boolean(value));

/** Does this prop stay as it is for good? Solid hands constants over as plain values and everything live as a getter. */
export function fixed(props: object, key: PropertyKey): boolean {
  const given = own(props, key);
  return given ? "value" in given : plain(props);
}
/** Shows what `make` builds while `on`. When the answer cannot change it is a plain condition, without a computation. */
export function when(constant: boolean, on: Accessor<boolean>, make: () => Slot): Slot {
  return constant ? on() ? make() : undefined : <Show when={on()}>{make()}</Show>;
}

/** JSX in a prop is a getter: every read builds its elements again. This reads it once. */
export function once<P extends object, K extends keyof P>(props: P, key: K): Accessor<P[K]> {
  const given = own(props, key);
  if (!given && plain(props)) return () => undefined as P[K];
  if (given && "value" in given) { const value = given.value as P[K]; return () => value; }
  return createMemo(() => props[key]);
}

/** An optional slot: `make` runs only while there is something to show, and gets it already built.
 * A slot that is missing or constant needs no computation at all. */
export function slot<P extends object, K extends keyof P>(props: P, key: K, make: (value: Accessor<NonNullable<P[K]>>) => Slot): Slot {
  const given = own(props, key);
  if (!given && plain(props)) return undefined;
  if (given && "value" in given) { const value = given.value; return has(value) ? make(() => value) : undefined; }
  const value = createMemo(() => props[key]);
  return <Show when={has(value())}>{make(value as Accessor<NonNullable<P[K]>>)}</Show>;
}

export function styleWith(style: string | JSX.CSSProperties | undefined, name: string, value: string) {
  return typeof style === "string" ? `${style};${name}:${value}` : { ...style, [name]: value };
}

/** Runs the page's own handler before the block's. */
export function invoke<T, E extends Event>(handler: JSX.EventHandlerUnion<T, E> | undefined, event: Parameters<JSX.EventHandler<T, E>>[0]) {
  if (typeof handler === "function") handler(event);
  else if (handler) handler[0](handler[1], event);
}
export const give = <T,>(ref: unknown, element: T) => { if (typeof ref === "function") ref(element); };
