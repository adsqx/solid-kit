// What every block shares: attributes that add to the built-in ones, and slots that are built once.
import { $PROXY, attributes, classes, createMemo, getter, isServer, mergeProps, retag, splitProps, spreadOn, untrack, type Accessor, type ComponentProps, type JSX, type ValidComponent } from "#solid";

export type Slot = JSX.Element;
/** `data-*` may be given in an object too, not only as an attribute in JSX. */
export type Data = { [name: `data-${string}`]: string | number | boolean | undefined };
export type Part<T extends Element> = JSX.HTMLAttributes<T> & Data;
export type Look = { class?: JSX.HTMLAttributes<HTMLElement>["class"]; classList?: Record<string, boolean | undefined> | undefined; style?: JSX.CSSProperties | undefined };

/** `as` takes any element or component, a router's link for one, and then the block takes its attributes too. */
export type As<C extends ValidComponent, Own> = Own & { as?: C | ((props: any) => JSX.Element) | undefined } & Omit<ComponentProps<C>, keyof Own | "as">;

export const cls = (base: string, extra?: Look["class"]) => base && extra ? classes(base, extra) : base || extra as string || "";
/** The names of a `classList` that are on. */
export const named = (list: Look["classList"]) => list && Object.keys(list).filter(name => list[name]).join(" ");
const plain = (value: object) => !($PROXY in value);
/** How a prop was given. Props spread from a signal do not say: any of them may change. */
const own = (props: object, key: PropertyKey) => plain(props) ? Object.getOwnPropertyDescriptor(props, key) : undefined;
/** No attributes at all, and none to come? */
export const bare = (props: object): boolean => { if (!plain(props)) return false; for (const _ in props) return false; return true; };
/** Was the prop given when the block was made? */
export const passed = (props: object, key: PropertyKey): boolean => plain(props) ? key in props : untrack(() => key in props);

/** The attributes of a block's root: all props that the block does not know itself, with the built-in class in front, and `more`,
 * which the page cannot change. Each prop is looked at once. Keep the result in a constant and spread that alone: a call or a
 * second attribute next to {...attrs} makes Solid merge the props again for every element. */
export function root<P extends object, K extends keyof P>(props: P, known: readonly K[], builtIn: string, more?: object): Omit<P, K> & { class?: string | undefined } {
  type Attrs = Omit<P, K> & { class?: string | undefined };
  if (!plain(props)) { const rest = splitProps(props, known)[1] as unknown as Attrs; return mergeProps(rest, more ?? {}, { get class() { return cls(builtIn, rest.class) || undefined; } }) as unknown as Attrs; }
  const attrs = (more ?? {}) as Record<string, unknown>;
  if (builtIn && !("class" in props)) attrs["class"] = builtIn;
  for (const key of Object.keys(props)) {
    if (key in attrs || known.includes(key as K)) continue;
    const given = own(props, key)!, { get } = given;
    if (key === "class") Object.defineProperty(attrs, key, get ? { get: () => cls(builtIn, (props as Look).class), enumerable: true, configurable: true } : { value: cls(builtIn, given.value), enumerable: true, configurable: true, writable: true });
    else if (get) Object.defineProperty(attrs, key, getter(props, key, given));
    else attrs[key] = given.value;
  }
  return attrs as Attrs;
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
  const given = own(props, "parts"), fixed = given ? "value" in given && (!given.value || plain(given.value)) : plain(props);
  if (fixed) {
    const attrs = given?.value?.[name as string] as Attrs | undefined;
    if (!attrs) return { class: builtIn || undefined } as unknown as Result;
    return mergeProps(attrs, { get class() { return cls(builtIn, attrs.class); } }) as unknown as Result;
  }
  const live = mergeProps(() => ((props.parts as Record<string, Attrs> | undefined)?.[name as string] ?? {}) as Attrs);
  return mergeProps(live, { get class() { return cls(builtIn, live.class); } }) as unknown as Result;
}

/** Adds attributes to an element that its markup has already made; the built-in class goes in and comes back with the page's own.
 * Only what the page asked for costs time, so an element that nobody touched stays a plain copy of its template. */
export function adorn(node: Slot, attrs: (builtIn: string) => object, svg = false): Slot {
  if (!isServer) { const element = node as Element; spreadOn(element, attrs(element.getAttribute("class") ?? ""), svg); return element; }
  // On the server the element is text. An attribute that is written twice counts once, the first one.
  return retag(node, html => {
    const [head, tag, builtIn] = /^(<[\w-]+(?: (?:data-hk|_hk)=\S+?)?)(?: class="([^"]*)")?(?=[ />])/.exec(html)!;
    return tag + attributes(attrs(builtIn ?? "")) + html.slice(head.length);
  });
}
/** Gives an inner element what the page said about it in `parts`. */
export const dress = <P extends { parts?: object | undefined }, K extends keyof Parts<P>>(node: Slot, props: P, name: K): Slot =>
  fixed(props, "parts") && !(props.parts as Parts<P> | undefined)?.[name] ? node : adorn(node, builtIn => part(builtIn, props, name));

/** Anything to show? 0 is a value; `false`, an empty list or a fragment that turns out empty is not. */
export const has = (value: unknown): boolean => value === 0 || (Array.isArray(value) ? value.some(has) : typeof value === "function" ? has(value()) : Boolean(value));

/** Does this prop stay as it is for good? Solid hands constants over as plain values and everything live as a getter. */
export function fixed(props: object, key: PropertyKey): boolean {
  const how = own(props, key);
  return how ? "value" in how : plain(props);
}
/** Shows what `make` builds while `on`. When the answer cannot change it is a plain condition, without a computation. */
export function when(constant: boolean, on: Accessor<boolean>, make: () => Slot): Slot {
  if (constant) return on() ? make() : undefined;
  const shown = createMemo(on);  // <Show> does the same with three memos and a component
  return createMemo(() => shown() ? make() : undefined) as unknown as Slot;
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
  return when(false, () => has(value()), () => make(value as Accessor<NonNullable<P[K]>>));
}

export function styleWith(style: Part<HTMLElement>["style"], name: string, value: string) {
  return typeof style === "string" ? `${style};${name}:${value}` : { ...style, [name]: value };
}

/** Runs the page's own handler before the block's. */
export function invoke<T, E extends Event>(handler: JSX.EventHandlerUnion<T, E> | undefined, event: Parameters<JSX.EventHandler<T, E>>[0]) {
  if (typeof handler === "function") handler(event);
  else if (handler) handler[0](handler[1], event);
}
export const give = <T,>(ref: unknown, element: T) => { if (typeof ref === "function") ref(element); };
