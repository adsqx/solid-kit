// A conversation, for people or a model. Nothing here knows a protocol: give it text, signals or store fields, from any source.
import { Show, createContext, createMemo, createSignal, onCleanup, onMount, splitProps, useContext, type Accessor, type JSX } from "solid-js";
import { KitButton } from "./button";
import { Card, Fold, type CardProps } from "./card";
import { InputGroup } from "./field";
import { CheckIcon, CloseIcon, CopyIcon, DownIcon, SendIcon } from "./icons";
import { bag, cls, dress, fixed, give, has, invoke, once, root, slot, styleWith, when, type Part, type Slot } from "./presentation";
import { Spinner } from "./values";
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
  return <div class="kit-chat-frame"><div tabIndex={0} role="log" aria-label={props.label} {...attrs} ref={element => { box = element; give(props.ref, element); }}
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
  const attrs = root(bag(props, "rootProps"), [], "kit-bubble", { get "data-from"() { return props.from ?? "them"; }, get "aria-busy"() { return props.busy || undefined; } });
  const card = root(props, ["from", "author", "time", "lead", "busy", "rootProps"], "kit-bubble-card", { as: "div", get tone() { return props.tone ?? (props.from === "me" ? "accent" : props.from === "plain" ? "ghost" : "plain"); } });
  return <article {...attrs}>
    {slot(props, "lead", lead => <span class="kit-bubble-lead">{lead()}</span>)}
    <div>{when(constant, () => has(author()) || has(time()), () => <div class="kit-bubble-by">{author()}{when(constant, () => has(time()), () => <small>{time()}</small>)}</div>)}
      <Card {...card as CardProps}/></div></article>;
}

export type StepState = "waiting" | "running" | "done" | "failed";
const marks: Record<StepState, () => Slot> = { waiting: () => <span class="kit-dot" data-status="offline"/>, running: () => <Spinner/>, done: () => <CheckIcon/>, failed: () => <CloseIcon/> };
type Words = Partial<Record<StepState, string>>;
const Said = createContext<() => Words | undefined>(() => undefined), said: Record<StepState, string> = { waiting: "waiting", running: "running", done: "done", failed: "failed" };
/** What a model did on the way: calls of functions, searches, thoughts. A fold with TraceSteps in it. `labels`: the words for a
 * state in another language, for the steps too. */
export function Trace(props: Omit<Parameters<typeof Fold>[0], "badge"> & { state?: StepState | undefined; note?: Slot; labels?: Words | undefined }) {
  const [own, rest] = splitProps(props, ["state", "note", "title", "class", "children", "labels"]);
  return <Said.Provider value={() => own.labels}><Fold {...rest} class={cls("kit-trace", own.class)} title={<>{own.state && <Mark state={own.state} labels={own.labels}/>}{own.title}</>} badge={slot(own, "note", note => <small>{note()}</small>)}><ol>{own.children}</ol></Fold></Said.Provider>;
}
const Mark = (props: { state: StepState; labels?: Words | undefined }) => <span class="kit-trace-mark" data-state={props.state} role="img" aria-label={props.labels?.[props.state] ?? said[props.state]}>{marks[props.state]()}</span>;
/** One step. With `input`, `output` or children it opens; without them it is a line, and with `href` a link. */
export function TraceStep(props: Omit<Part<HTMLLIElement>, "title"> & { title: Slot; href?: string | undefined; state?: StepState | undefined; /** How long it took, what it cost. */ note?: Slot; icon?: Slot; input?: Slot; output?: Slot; inputLabel?: Slot; outputLabel?: Slot; open?: boolean | undefined; labels?: Words | undefined }) {
  const attrs = root(props, ["title", "href", "state", "note", "icon", "input", "output", "inputLabel", "outputLabel", "open", "labels", "children"], "kit-step", { get "aria-busy"() { return props.state === "running" || undefined; } }), words = useContext(Said);
  const input = once(props, "input"), output = once(props, "output"), more = once(props, "children"), folds = createMemo(() => has(input()) || has(output()) || has(more()));
  const head = () => <><Show when={props.icon} fallback={<Mark state={props.state ?? "done"} labels={props.labels ?? words()}/>}>{icon => <span class="kit-trace-mark" data-state={props.state ?? "done"}>{icon()}</span>}</Show>{props.title}</>;
  // Words that still come are written into the same block.
  const code = (label: () => Slot, body: Accessor<Slot>) => { const text = createMemo(() => typeof body() === "string"); return <Show when={text()} fallback={body()}><CodeBlock title={label()}>{body()}</CodeBlock></Show>; };
  return <li {...attrs}>
    <Show when={folds()} fallback={<div class="kit-step-line"><span class="kit-title"><Show when={props.href} fallback={head()}><a href={props.href}>{head()}</a></Show></span>{slot(props, "note", note => <small>{note()}</small>)}</div>}>
      <Fold open={props.open} title={head()} badge={slot(props, "note", note => <small>{note()}</small>)}>
        <Show when={has(input())}>{code(() => props.inputLabel ?? "Input", input)}</Show><Show when={has(output())}>{code(() => props.outputLabel ?? "Output", output)}</Show>{more()}</Fold></Show></li>;
}

/** Code, JSON or terminal output with a button that copies it. Give coloured markup as children and the plain text as `text`. */
export function CodeBlock(props: Omit<Part<HTMLElement>, "title"> & { title?: Slot; text?: string | undefined; copyLabel?: string | undefined; /** Line numbers. */ lines?: boolean | undefined; parts?: { code?: Part<HTMLElement> | undefined } | undefined }) {
  const attrs = root(props, ["title", "text", "copyLabel", "lines", "children", "parts"], "kit-code-block"), [copied, setCopied] = createSignal(false), content = once(props, "children");
  const plain = () => { const all = props.text ?? content(); return typeof all === "string" ? all : undefined; };
  let code!: HTMLElement, timer = 0;
  onCleanup(() => clearTimeout(timer));
  const copy = async () => {
    // Without a permission or https the words are at least selected, ready for the keys that copy.
    try { await navigator.clipboard.writeText(plain() ?? code.textContent ?? ""); } catch { getSelection()?.selectAllChildren(code); return; }
    setCopied(true); clearTimeout(timer); timer = window.setTimeout(() => setCopied(false), 1600);
  };
  return <figure {...attrs}><figcaption><span>{props.title}</span><KitButton look="icon" aria-label={props.copyLabel ?? "Copy"} onClick={copy}><Show when={copied()} fallback={<CopyIcon/>}><CheckIcon/></Show></KitButton></figcaption>
    <pre tabindex="0" data-lines={props.lines || undefined}>{dress(<code ref={code}><Show when={props.lines && plain() !== undefined} fallback={content() ?? props.text}>{plain()!.split("\n").map(line => <span>{line + "\n"}</span>)}</Show></code>, props, "code")}</pre></figure>;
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
