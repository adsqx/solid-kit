/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useState, useLayoutEffect, useEffect, useRef, useSyncExternalStore, Fragment } from "react";
import { createPortal } from "react-dom";
import { KitButton } from "./button";
import { CloseIcon } from "./icons";
import { modal, subscribeModal } from "./layer";
import { part, has, useElement, type Part, type Native, type Slot } from "./presentation";
import type { Tone } from "./values";
import "../../src/values.css";
import "../../src/toast.css";
export type ToastProps = Omit<Part<HTMLDivElement>, "title" | "onClose"> & { title: Slot; tone?: Tone | undefined; actions?: Slot; closeLabel: string; onClose: () => void; parts?: { content?: Part<HTMLDivElement> | undefined; close?: Native<"button"> | undefined } | undefined };
export function Toast({ title, tone = "flat", actions, closeLabel, onClose, children, parts, ...rest }: ToastProps) {
  return <div role="status" {...part("kit-toast", rest)}><span className="kit-dot" data-tone={tone}/>
    <div {...parts?.content}><strong>{title}</strong>{has(children) && <p>{children}</p>}</div>
    {actions}<KitButton look="icon" {...parts?.close} aria-label={closeLabel} onClick={event => {
      parts?.close?.onClick?.(event); if (!event.defaultPrevented) onClose();
    }}><CloseIcon/></KitButton></div>;
}
/** A button in a toast, such as Undo. A press also closes the toast. */
export type ToastAction = { label: string; run: () => void };
export type Note = { id: number; title: Slot; text?: Slot; tone?: Tone | undefined; /** The same list as in Solid and Angular. A function draws something else. */ actions?: readonly ToastAction[] | ((close: () => void) => Slot) | undefined; /** ms on the screen; 0 stays until closed */ time?: number | undefined };
const empty: readonly Note[] = [];
let notes = empty;
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
function setNotes(update: (all: readonly Note[]) => readonly Note[]) {
  notes = update(notes);
  listeners.forEach(fn => fn());
}
let next = 0;
/** Says it from anywhere: toast("Saved"). One <Toaster/> on the page shows them. Call it in handlers, never while a server renders. */
export function toast(title: Slot, options: Omit<Note, "id" | "title"> = {}) {
  const id = ++next;
  setNotes(all => [...all, { ...options, title, id }]);
  return id;
}
toast.close = (id?: number) => { setNotes(all => id === undefined ? [] : all.filter(note => note.id !== id)); };
toast.update = (id: number, change: Partial<Omit<Note, "id">>) => { setNotes(all => all.map(note => note.id === id ? { ...note, ...change } : note)); };
/** Follows work: the same toast says it runs, then how it ended. */
toast.promise = async <T,>(work: Promise<T>, say: { loading: Slot; done: Slot | ((value: T) => Slot); failed: Slot | ((error: unknown) => Slot) }) => {
  const id = toast(say.loading, { time: 0 });
  const word = <V,>(text: Slot | ((value: V) => Slot), value: V) => typeof text === "function" ? (text as (value: V) => Slot)(value) : text;
  try { const value = await work; toast.update(id, { title: word(say.done, value), tone: "up", time: undefined }); return value; }
  catch (error) { toast.update(id, { title: word(say.failed, error), tone: "down", time: undefined }); throw error; }
};

/** The place where toasts appear. Time stands still while the pointer or the focus is on them, and while nobody sees the page. */
export function Toaster(props: Part<HTMLElement> & { label?: string | undefined; closeLabel?: string | undefined; limit?: number | undefined; time?: number | undefined; position?: "top" | "top-start" | "top-end" | "bottom" | "bottom-start" | "bottom-end" | undefined }) {
  const { label = "Notifications", closeLabel = "Close", limit = 4, time = 5000, position = "bottom-end", ref, onPointerEnter, onPointerLeave, onFocus, onBlur, ...rest } = props;
  const all = useSyncExternalStore(subscribe, () => notes, () => empty);
  const place = useSyncExternalStore(subscribeModal, modal, () => undefined);
  const [region, connect] = useElement(ref), before = useRef<HTMLElement | null>(null);
  const [over, setOver] = useState(false), [inside, setInside] = useState(false), [away, setAway] = useState(false);
  useEffect(() => {
    const change = () => setAway(document.hidden);
    change(); document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  useLayoutEffect(() => {
    const node = region.current!;
    if (node.showPopover) { node.popover = "manual"; node.showPopover(); }
    return () => { if (node.hidePopover && node.isConnected) node.hidePopover(); };
  }, [place, region]);
  useLayoutEffect(() => {
    const node = region.current!;
    if (inside && document.activeElement === document.body) {
      (node.querySelector<HTMLElement>("button") ?? before.current)?.focus({ preventScroll: true });
      setInside(node.contains(document.activeElement));
    }
  }, [all, inside, region]);
  const content = <section {...part("kit-toaster", rest)} ref={connect} aria-label={label} data-position={position}
    onPointerEnter={event => { onPointerEnter?.(event); setOver(true); }} onPointerLeave={event => { onPointerLeave?.(event); setOver(false); }}
    onFocus={event => { onFocus?.(event); if (!inside && event.relatedTarget instanceof HTMLElement) before.current = event.relatedTarget; setInside(true); }}
    onBlur={event => { onBlur?.(event); if (!event.currentTarget.contains(event.relatedTarget)) setInside(false); }}>
    <div aria-live="polite" className="kit-toaster-list">{all.map((note, i) => {
      const close = () => toast.close(note.id);
      return <Fragment key={note.id}><Timer id={note.id} time={note.time ?? time} held={over || inside || away}/>
        {i >= all.length - limit && <Toast role={note.tone === "down" ? "alert" : "none"} title={note.title} tone={note.tone} closeLabel={closeLabel}
          onClose={close} actions={typeof note.actions === "function" ? note.actions(close) : note.actions?.map(action =>
            <KitButton key={action.label} look="quiet" onClick={() => { action.run(); close(); }}>{action.label}</KitButton>)}>{note.text}</Toast>}</Fragment>;
    })}</div>
  </section>;
  return <div className="kit-toaster-home">{place ? createPortal(content, place) : content}</div>;
}
function Timer({ id, time, held }: { id: number; time: number; held: boolean }) {
  useEffect(() => {
    if (held || time <= 0) return;
    const timer = window.setTimeout(() => toast.close(id), time);
    return () => window.clearTimeout(timer);
  }, [held, time, id]);
  return null;
}
