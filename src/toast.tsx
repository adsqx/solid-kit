import { For, Show, apart, createMemo, createSignal, onCleanup, onMount, splitProps, untrack, watch, type JSX } from "#solid";
import { KitButton } from "./button";
import { CloseIcon } from "./icons";
import { leave, windows } from "./layer";
import { give, invoke, part, root, slot, type Part, type Slot } from "./presentation";
import type { Tone } from "./values";
import "./values.css";
import "./toast.css";

export type ToastProps = Omit<Part<HTMLDivElement>, "title" | "onClose"> & { title: Slot; tone?: Tone | undefined; actions?: Slot; closeLabel: string; onClose: () => void; parts?: { content?: Part<HTMLDivElement> | undefined; close?: JSX.ButtonHTMLAttributes<HTMLButtonElement> | undefined } | undefined };
/** What has just happened, floating over any page; a reader says it when it is free. */
export function Toast(props: ToastProps) {
  const attrs = root(props, ["title", "tone", "actions", "closeLabel", "onClose", "children", "parts"], "kit-toast"), content = part("", props, "content"), close = part("", props, "close"), [button, given] = splitProps(close, ["onClick"]);
  return <div role="status" {...attrs}><span class="kit-dot" data-tone={props.tone ?? "flat"}/>
    <div {...content}><strong>{props.title}</strong>{slot(props, "children", body => <p>{body()}</p>)}</div>
    {props.actions}<KitButton look="icon" {...given} aria-label={props.closeLabel} onClick={event => { invoke(button.onClick, event); if (!event.defaultPrevented) props.onClose(); }}><CloseIcon/></KitButton></div>;
}

/** A button in a toast, such as Undo. A press also closes the toast. */
export type ToastAction = { label: string; run: () => void };
export type Note = { id: number; title: Slot; text?: Slot; tone?: Tone | undefined; /** The same list as in React and Angular. A function draws something else. */ actions?: readonly ToastAction[] | ((close: () => void) => Slot) | undefined; /** ms on the screen; 0 stays until closed */ time?: number | undefined };
const [notes, writeNotes] = createSignal<readonly Note[]>([]), setNotes = (change: (all: readonly Note[]) => readonly Note[]) => apart(() => { writeNotes(change); });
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
  let region!: HTMLElement, home!: HTMLDivElement, from: Element | null = null;
  const attrs = root(props, ["label", "closeLabel", "limit", "time", "position", "ref", "onPointerEnter", "onPointerLeave", "onFocusIn", "onFocusOut"], "kit-toaster");
  const [over, setOver] = createSignal(false), [inside, setInside] = createSignal(false), [away, setAway] = createSignal(false), held = createMemo(() => over() || inside() || away());
  // Above whatever is open now: the top layer is a stack, and the newest is on top. Everything outside an open modal window can
  // neither be pressed nor read out, so for that time the toasts live in the window.
  const raise = () => {
    const modal = document.activeElement?.closest("dialog:modal") ?? windows().at(-1) ?? Array.from(document.querySelectorAll("dialog:modal")).at(-1), place = modal ?? home;
    if (region.parentNode !== place) {
      place.append(region);
      modal?.addEventListener("close", () => { if (region.parentNode === modal && home.isConnected) { home.append(region); raise(); } }, { once: true });  // the page's props <dialog>
    }
    if (region.matches(":popover-open")) region.hidePopover();
    region.showPopover();
  };
  // The browser forgets the focus of what is removed: it goes to the next toast, or back to where it came from.
  const pass = () => {
    const next = region.querySelector(".kit-toast:not(.kit-leaving) button") ?? from;
    if (next instanceof HTMLElement && next.isConnected) next.focus({ preventScroll: true });
    setInside(region.contains(document.activeElement));
  };
  onMount(() => {
    const look = () => setAway(document.hidden);
    region.popover = "manual"; region.showPopover();  // before the first toast: a reader follows only a place that it knows
    look(); document.addEventListener("visibilitychange", look);
    onCleanup(() => { region.remove(); document.removeEventListener("visibilitychange", look); });
  });
  watch(windows, raise, true);
  const ids = createMemo<readonly number[]>((before = []) => { const now = notes().map(note => note.id); return now.length === before.length && now.every((id, at) => id === before[at]) ? before : now; });
  return <div class="kit-toaster-home" ref={home}><section {...attrs} ref={element => { region = element; give(props.ref, element); }} aria-label={props.label ?? "Notifications"} data-position={props.position ?? "bottom-end"}
    onPointerEnter={event => { invoke(props.onPointerEnter, event); setOver(true); }} onPointerLeave={event => { invoke(props.onPointerLeave, event); setOver(false); }}
    onFocusIn={event => { invoke(props.onFocusIn, event); if (!inside()) from = event.relatedTarget as Element | null; setInside(true); }}
    onFocusOut={event => { invoke(props.onFocusOut, event); if (!(event.relatedTarget instanceof Node && region.contains(event.relatedTarget))) setInside(false); }}>
    <div aria-live="polite" class="kit-toaster-list"><For each={ids()}>{(id, index) => {
      const find = () => notes().find(note => note.id === id);
      let shown = untrack(find)!;
      const note = () => shown = find() ?? shown, close = () => toast.close(id);
      return <><Timer time={note().time ?? props.time ?? 5000} held={held()} end={close}/>
        <Show when={index() >= ids().length - (props.limit ?? 4)}><Shown onEnter={raise} onLeave={pass}
          role={note().tone === "down" ? "alert" : "none"} title={note().title} tone={note().tone} closeLabel={props.closeLabel ?? "Close"} onClose={close} actions={drawActions(note().actions, close)}>{note().text}</Shown></Show></>;
    }}</For></div>
  </section></div>;
}
const drawActions = (actions: Note["actions"], close: () => void): Slot => typeof actions === "function" ? actions(close) :
  actions?.map(action => <KitButton look="quiet" onClick={() => { action.run(); close(); }}>{action.label}</KitButton>);
function Shown(props: ToastProps & { onEnter: () => void; onLeave: () => void }) {
  let card!: HTMLDivElement;
  const [own, rest] = splitProps(props, ["onEnter", "onLeave"]);
  onMount(() => { own.onEnter(); onCleanup(() => { leave(card, true); if (card.contains(document.activeElement)) queueMicrotask(own.onLeave); }); });
  return <Toast ref={card} {...rest}/>;
}
function Timer(props: { time: number; held: boolean; end: () => void }) {
  return <Show when={props.time > 0 && !props.held && props.time} keyed>{time => { const timer = setTimeout(() => props.end(), time); onCleanup(() => clearTimeout(timer)); return undefined; }}</Show>;
}
