// A conversation, for people or a model. Nothing here knows a protocol: give it text, signals or store fields, from any source.
import { Show, createSignal, flag, onCleanup, onMount, splitProps, type JSX } from "#solid";
import { KitButton } from "./button";
import { Card, type CardProps } from "./card";
import { InputGroup } from "./field";
import { CloseIcon, DownIcon, SendIcon } from "./icons";
import { bag, cls, fixed, give, has, invoke, once, root, slot, styleWith, when, type Part, type Slot } from "./presentation";
import "./chat.css";

/** The scrolling box of a conversation. While the reader is at the end it follows new words; when they scroll up it stays,
 * and a button leads back. Old messages out of view are neither laid out nor painted. */
export function ChatLog(props: Part<HTMLDivElement> & { label: string; endLabel?: string | undefined }) {
  const attrs = root(props, ["label", "endLabel", "children", "ref", "onScroll"], "kit-chat"), [end, setEnd] = createSignal(true);
  let box!: HTMLDivElement, list!: HTMLDivElement, last = 0;
  const down = () => { box.scrollTop = box.scrollHeight; last = box.scrollTop; };
  // The second message (the first may be a button for older ones) and where it was: older messages above must not push the talk away.
  // At the very top no browser keeps the place, and Safari does not anywhere.
  let mark: Element | undefined, place = 0;
  const note = () => { const rows = (list.querySelector(".kit-chat-list") ?? list).children; mark = rows[1] ?? rows[0]; place = mark?.getBoundingClientRect().top ?? 0; };
  // Only a move up means that the reader looks back: words that came since the last move also make the end farther away.
  const look = () => {
    const top = box.scrollTop, far = box.scrollHeight - top - box.clientHeight;
    if (far < 2 || top > last && far < 48) setEnd(true); else if (top < last) setEnd(false);
    last = top; note();
  };
  onMount(() => {
    const size = new ResizeObserver(() => {
      if (end()) return down();
      const was = mark, at = place;
      note();
      if (was !== mark && was && list.contains(was)) { const moved = was.getBoundingClientRect().top - at; if (Math.abs(moved) > 1) { box.scrollTop += moved; last = box.scrollTop; note(); } }
    });
    size.observe(list); size.observe(box);
    onCleanup(() => size.disconnect());
  });
  return <div class="kit-chat-frame"><div tabindex={0} role="log" aria-label={props.label} {...attrs} ref={element => { box = element; give(props.ref, element); }}
    onScroll={event => { invoke(props.onScroll, event); look(); }}><div class="kit-chat-list" ref={list}>{props.children}</div></div>
    <Show when={!end()}><KitButton look="icon" class="kit-chat-end" aria-label={props.endLabel ?? "To the newest message"} onClick={() => { setEnd(true); down(); }}><DownIcon/></KitButton></Show></div>;
}

export type BubbleProps = Omit<CardProps, "as" | "title" | "eyebrow" | "hint"> & {
  /** me: on the right, tinted. them: on the left. plain: the whole width, for long answers. */ from?: "me" | "them" | "plain" | undefined;
  author?: Slot; time?: Slot; lead?: Slot; /** Words are still coming. */ busy?: boolean | undefined; rootProps?: Part<HTMLElement> | undefined;
};
/** One message: a Card with a side. Tools, pictures and a Trace go inside like in any card. */
export function Bubble(props: BubbleProps) {
  const author = once(props, "author"), time = once(props, "time"), constant = fixed(props, "author") && fixed(props, "time");
  const attrs = root(bag(props, "rootProps"), [], "kit-bubble", { get "data-from"() { return props.from ?? "them"; }, get "aria-busy"() { return flag(props.busy || undefined); } });
  const card = root(props, ["from", "author", "time", "lead", "busy", "rootProps"], "kit-bubble-card", { as: "div", get tone() { return props.tone ?? (props.from === "me" ? "accent" : props.from === "plain" ? "ghost" : "plain"); } });
  return <article {...attrs}>
    {slot(props, "lead", lead => <span class="kit-bubble-lead">{lead()}</span>)}
    <div>{when(constant, () => has(author()) || has(time()), () => <div class="kit-bubble-by">{author()}{when(constant, () => has(time()), () => <small>{time()}</small>)}</div>)}
      <Card {...card as CardProps}/></div></article>;
}

/** A file that goes with a message, or waits to. */
export function Attachment(props: Omit<Part<HTMLDivElement>, "children"> & { name: string; note?: Slot; icon?: Slot; src?: string | undefined; /** Percent sent so far. */ progress?: number | undefined; onRemove?: (() => void) | undefined; removeLabel?: string | undefined }) {
  const attrs = root(props, ["name", "note", "icon", "src", "progress", "onRemove", "removeLabel", "style"], "kit-attachment");
  return <div {...attrs} style={props.progress === undefined ? props.style : styleWith(props.style, "--at", props.progress + "%")} data-busy={props.progress !== undefined && props.progress < 100 || undefined}>
    {props.src ? <img src={props.src} alt="" loading="lazy"/> : props.icon}<span><strong>{props.name}</strong>{slot(props, "note", note => <small>{note()}</small>)}</span>
    <Show when={props.onRemove}><KitButton look="icon" aria-label={props.removeLabel ?? "Remove " + props.name} onClick={() => props.onRemove?.()}><CloseIcon/></KitButton></Show></div>;
}

/** Where a message is written: it grows with the text, Enter sends, Shift+Enter breaks the line. While `busy` the button stops the answer. */
export function ChatInput(props: Omit<JSX.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onInput" | "children"> & {
  value: string; onInput: (value: string) => void; onSend: (value: string) => void; onStop?: (() => void) | undefined; busy?: boolean | undefined; label: string; sendLabel?: string | undefined; stopLabel?: string | undefined;
  /** Files and quotes above the text. */ above?: Slot; /** Buttons and a model picker under it. */ tools?: Slot; rootProps?: Part<HTMLDivElement> | undefined;
}) {
  const [own, rest] = splitProps(props, ["value", "onInput", "onSend", "onStop", "busy", "label", "sendLabel", "stopLabel", "above", "tools", "rootProps", "onKeyDown"]);
  const send = () => { const text = own.value.trim(); if (text && !own.busy && !rest.disabled) own.onSend(text); }, [frame, frameRest] = splitProps(bag(own, "rootProps"), ["class"]);
  return <InputGroup {...frameRest} class={cls("kit-chat-input", frame.class)}>{slot(own, "above", above => <div class="kit-chat-above">{above()}</div>)}
    <textarea rows={1} data-grow="" aria-label={own.label} placeholder={own.label} {...rest} value={own.value} onInput={event => own.onInput(event.currentTarget.value)}
      onKeyDown={event => { invoke(own.onKeyDown, event); if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229 /* Safari ends a composition with it */ && !event.defaultPrevented) { event.preventDefault(); send(); } }}/>
    <div class="kit-chat-tools">{own.tools}<Show when={own.busy && own.onStop} fallback={<KitButton look="solid" class="kit-chat-send" aria-label={own.sendLabel ?? "Send"} disabled={own.busy || rest.disabled || !own.value.trim()} onClick={send}><SendIcon/></KitButton>}>
      <KitButton look="solid" class="kit-chat-send" aria-label={own.stopLabel ?? "Stop"} onClick={() => own.onStop?.()}><i/></KitButton></Show></div></InputGroup>;
}
