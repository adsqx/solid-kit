// What the kit needs from Solid, for 1.9. The twin for Solid 2 is solid-2.ts; `#solid` in package.json picks one by the export
// condition `solid-2`. Only what the two versions do differently is written here, the rest passes through.
import { createEffect, createMemo, createRenderEffect, on, sharedConfig, type Accessor, type JSX } from "solid-js";
import { spread, ssrElement } from "solid-js/web";

export { $PROXY, For, Show, createContext, createMemo, createSelector, createSignal, createUniqueId, mapArray, mergeProps, onCleanup, onMount, splitProps, untrack, useContext } from "solid-js";
export type { Accessor, ComponentProps, JSX, Setter, ValidComponent } from "solid-js";
export { Dynamic, isServer } from "solid-js/web";

/** After each change of what `source` reads, `run` gets it. Nothing in `run` is a dependency; `onCleanup` works there and in onMount. */
export const watch = <T>(source: Accessor<T>, run: (value: T) => void, defer = false): void => createEffect(on(source, value => run(value), { defer }));
/** The same, before the page's own effects: for what belongs to the drawing. */
export const watchDom = <T>(source: Accessor<T>, run: (value: T) => void, defer = false): void => createRenderEffect(on(source, value => run(value), { defer }));
/** After a callback that may have changed the props: they are read again. Here they are never behind. */
export const settle = (): void => {};
/** For what must be seen at once wherever it is called: an action of Solid 2 would hold the write until it ends. */
export const apart = (run: () => void): void => run();
/** A memo that keeps its value while `equals` holds. */
export const memoWith = <T>(fn: () => T, equals: (a: T, b: T) => boolean): Accessor<T> => createMemo<T>(fn, undefined as T, { equals });
/** Does the browser take over what a server rendered right now? */
export const hydrating = (): boolean => Boolean(sharedConfig.context);
/** The getter of a live prop, to be defined on another object. */
export const getter = (_props: object, _key: PropertyKey, given: PropertyDescriptor): PropertyDescriptor => given;
/** A yes or no in an `aria-` attribute. Solid 2 would write nothing for `false` and an empty text for `true`. */
export type Flag = boolean;
export const flag = <T>(value: T): T => value;
/** Two classes in one attribute. */
export const classes = (base: string, extra: JSX.HTMLAttributes<HTMLElement>["class"]): string => base + " " + extra;
/** Attributes on an element that is there already. */
export const spreadOn = (element: Element, attrs: object, svg: boolean): void => spread(element, attrs, svg, true);
/** The attributes as a server writes them, with a space in front. */
export const attributes = (attrs: object): string => (ssrElement("i", attrs, "", false) as unknown as { t: string }).t.slice(2, -"></i>".length);
/** Changes the text of an element that a server made. */
export const retag = (node: JSX.Element, change: (html: string) => string): JSX.Element => ({ t: change((node as unknown as { t: string }).t) }) as unknown as JSX.Element;
