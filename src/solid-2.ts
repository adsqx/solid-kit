// What the kit needs from Solid, for 2. The twin of solid-1.ts: the same names, and the behaviour that the components are
// written for. A write in a handler is in the page when it returns, onCleanup works in onMount, props split into plain objects.
import { $PROXY, createContext as context, createEffect, createMemo, createRenderEffect, createSignal as signal, flush, getOwner, omit, onCleanup as cleanup, onSettled, untrack, type Accessor, type Context, type Setter, type SignalOptions } from "solid-js";
import { sharedConfig } from "solid-js/internal";
import { isServer, spread, ssrElement, type JSX } from "@solidjs/web";

export { $PROXY, For, Show, createMemo, createUniqueId, mapArray, merge as mergeProps, untrack, useContext } from "solid-js";
export type { Accessor, Setter } from "solid-js";
export { Dynamic, isServer } from "@solidjs/web";
export type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";

// Effects and onMount run inside a flush: it picks up their writes itself, and refuses a flush of their own.
let ends: (() => void)[] | undefined;
function within(run: () => void): () => void {
  const outer = ends, mine: (() => void)[] = ends = [];
  try { untrack(run); } finally { ends = outer; }
  return () => { for (const end of mine) end(); };
}
export const onCleanup = (fn: () => void): void => { if (ends) ends.push(fn); else cleanup(fn); };
export const onMount = (fn: () => void): void => onSettled(() => within(fn));
export const watch = <T>(source: Accessor<T>, run: (value: T) => void, defer = false): void => createEffect(source, value => within(() => run(value as T)), { defer });
export const watchDom = <T>(source: Accessor<T>, run: (value: T) => void, defer = false): void => createRenderEffect(source, value => within(() => run(value as T)), { defer });

/** Outside of a component and of an effect the page is up to date when the setter returns. */
export function settle(): void {
  if (ends || getOwner()) return;
  // Inside an action the writes wait for its end, and only there flush() throws of its own.
  try { flush(); } catch (error) { if (!(error instanceof Error) || !error.message.startsWith("[FLUSH_IN_ACTION]")) throw error; }
}
/** A microtask later the write is no longer the action's; what the action began with has gone before it, as in every write below. */
export const apart = (run: () => void): void => { queueMicrotask(run); };
export function createSignal<T>(): [Accessor<T | undefined>, Setter<T | undefined>];
export function createSignal<T>(value: T, options?: SignalOptions<T>): [Accessor<T>, Setter<T>];
export function createSignal<T>(value?: T, options?: SignalOptions<T>) {
  const [get, set] = signal(value as Exclude<T, Function>, { ...options, ownedWrite: true } as SignalOptions<T>);
  // What the page wrote before in this event goes first and alone: when it asks for data it is held until they come, and a list
  // that closes in the same flush would stay open for that time.
  return [get, (next: Exclude<T, Function>) => { settle(); const now = set(next); settle(); return now; }];
}
export const memoWith = <T>(fn: () => T, equals: (a: T, b: T) => boolean): Accessor<T> => createMemo<T>(fn, { equals });
export const createSelector = <T>(source: Accessor<T>) => (key: T): boolean => source() === key;

export function createContext<T>(): Context<T | undefined> & { Provider: Context<T> };
export function createContext<T>(value: T): Context<T> & { Provider: Context<T> };
export function createContext<T>(value?: T) { const made = context<T | null>(value ?? null); return Object.assign(made, { Provider: made }); }

const own = Object.getOwnPropertyDescriptor;
// On a server the getter of a prop reads its own object, so it cannot move to another.
export const getter = (props: object, key: PropertyKey, given: PropertyDescriptor): PropertyDescriptor =>
  isServer ? { get: () => (props as Record<PropertyKey, unknown>)[key], enumerable: true, configurable: true } : given;
/** Plain objects stay plain, as in 1.9: what is constant can still be told from what is live. */
type Split<T, K extends (readonly (keyof T)[])[]> = [...{ [P in keyof K]: Pick<T, K[P][number]> }, { [P in keyof T as Exclude<P, K[number][number]>]: T[P] }];
export function splitProps<T extends object, K extends [readonly (keyof T)[], ...(readonly (keyof T)[])[]]>(props: T, ...groups: K): Split<T, K>;
export function splitProps(props: object, ...groups: (readonly PropertyKey[])[]): object[] {
  if ($PROXY in props) return [...groups.map(keys => omit(props as Record<PropertyKey, unknown>, key => !keys.includes(key))), omit(props as Record<PropertyKey, unknown>, ...groups.flat())];
  const parts: object[] = [...groups.map(() => ({})), {}];
  for (const key of Object.keys(props)) {
    const at = groups.findIndex(keys => keys.includes(key)), given = own(props, key)!;
    Object.defineProperty(parts[at < 0 ? groups.length : at], key, given.get ? getter(props, key, given) : given);
  }
  return parts;
}

export const hydrating = (): boolean => Boolean(sharedConfig.hydrating);
export type Flag = "true" | "false";
export function flag(value: boolean): Flag;
export function flag(value: unknown): Flag | undefined;
export function flag(value: unknown) { return value == null ? undefined : value === false || value === "false" ? "false" : "true"; }
/** Solid 2 takes lists and objects as a class too. */
export const classes = (base: string, extra: JSX.ClassValue): string => typeof extra === "string" ? base + " " + extra : [base, extra] as unknown as string;
export const spreadOn = (element: Element, attrs: object, _svg: boolean): void => { spread(element, attrs, true); };
export const attributes = (attrs: object): string => (ssrElement("i", attrs, "", false) as unknown as { t: string }).t.slice(2, -"></i>".length);
// What still waits for data makes a list of texts, and the element begins in the first.
export const retag = (node: JSX.Element, change: (html: string) => string): JSX.Element => {
  const made = node as unknown as { t: string | string[] };
  return { ...made, t: typeof made.t === "string" ? change(made.t) : [change(made.t[0]!), ...made.t.slice(1)] } as unknown as JSX.Element;
};
