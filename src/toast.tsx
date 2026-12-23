import { For, Show, createSignal, onCleanup, onMount, splitProps, type JSX } from "solid-js";
import { KitButton } from "./button";
import { CloseIcon } from "./icons";
import { give, part, root, slot, type Part, type Slot } from "./presentation";
import type { Tone } from "./values";
import "./values.css";
import "./toast.css";

export type ToastProps = Omit<Part<HTMLDivElement>, "title" | "onClose"> & { title: Slot; tone?: Tone | undefined; actions?: Slot; closeLabel: string; onClose: () => void; parts?: { content?: Part<HTMLDivElement> | undefined; close?: JSX.ButtonHTMLAttributes<HTMLButtonElement> | undefined } | undefined };
/** What has just happened, floating over any page; a reader says it when it is free. */
export function Toast(props: ToastProps) {
  const [own, rest] = splitProps(props, ["title", "tone", "actions", "closeLabel", "onClose", "children", "parts"]);
  const attrs = root("kit-toast", rest), content = part("", own, "content"), close = part("", own, "close");
  return <div role="status" {...attrs}><span class="kit-dot" data-tone={own.tone ?? "flat"}/>
    <div {...content}><strong>{own.title}</strong>{slot(own, "children", body => <p>{body()}</p>)}</div>
    {own.actions}<KitButton look="icon" {...close} aria-label={own.closeLabel} onClick={() => own.onClose()}><CloseIcon/></KitButton></div>;
}

export type Note = { id: number; title: Slot; text?: Slot; tone?: Tone | undefined; actions?: ((close: () => void) => Slot) | undefined; /** ms on the screen; 0 stays until closed */ time?: number | undefined };
const [notes, setNotes] = createSignal<readonly Note[]>([]);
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

/** The place where toasts appear. Time stands still while the pointer or the focus is on them. */
export function Toaster(props: Part<HTMLElement> & { label?: string | undefined; closeLabel?: string | undefined; limit?: number | undefined; time?: number | undefined; position?: "top" | "top-start" | "top-end" | "bottom" | "bottom-start" | "bottom-end" | undefined }) {
  let region!: HTMLElement, home!: HTMLDivElement;
  const [own, rest] = splitProps(props, ["label", "closeLabel", "limit", "time", "position", "ref"]), attrs = root("kit-toaster", rest), [held, hold] = createSignal(false);
  onMount(() => { region.popover = "manual"; onCleanup(() => region.remove()); });
  // Above whatever is open now: the top layer is a stack, and the newest is on top. Everything outside an open modal window can
  // neither be pressed nor read out, so for that time the toasts live in the window.
  const raise = () => {
    const modal = Array.from(document.querySelectorAll<HTMLDialogElement>("dialog:modal")).at(-1), place = modal ?? home;
    if (region.parentNode !== place) {
      place.append(region);
      modal?.addEventListener("close", () => { if (region.parentNode !== modal || !home.isConnected) return; home.append(region); if (notes().length) raise(); }, { once: true });
    }
    if (region.matches(":popover-open")) region.hidePopover();
    region.showPopover();
  };
  return <div class="kit-toaster-home" ref={home}><section {...attrs} ref={element => { region = element; give(own.ref, element); }} aria-label={own.label ?? "Notifications"} data-position={own.position ?? "bottom-end"}
    onPointerEnter={() => hold(true)} onPointerLeave={() => hold(false)} onFocusIn={() => hold(true)} onFocusOut={() => hold(false)}>
    <div aria-live="polite" class="kit-toaster-list"><For each={notes().slice(-(own.limit ?? 4)).map(note => note.id)}>{id => {
      const find = () => notes().find(note => note.id === id);
      let shown = find()!;
      const note = () => shown = find() ?? shown, close = () => toast.close(id);
      onMount(raise);
      onCleanup(() => { if (!notes().length && region.isConnected && region.matches(":popover-open")) region.hidePopover(); });
      return <><Timer time={note().time ?? own.time ?? 5000} held={held()} end={close}/>
        <Toast role={note().tone === "down" ? "alert" : "none"} title={note().title} tone={note().tone} closeLabel={own.closeLabel ?? "Close"} onClose={close} actions={note().actions?.(close)}>{note().text}</Toast></>;
    }}</For></div>
  </section></div>;
}
function Timer(props: { time: number; held: boolean; end: () => void }) {
  return <Show when={props.time > 0 && !props.held && props.time} keyed>{time => { const timer = setTimeout(() => props.end(), time); onCleanup(() => clearTimeout(timer)); return undefined; }}</Show>;
}
