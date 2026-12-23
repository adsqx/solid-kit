/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { KitButton } from "./button";
import { Card, Fold, type CardProps } from "./card";
import { InputGroup } from "./field";
import { CheckIcon, CloseIcon, CopyIcon, DownIcon, SendIcon } from "./icons";
import { cls, css, has, part, useElement, type Native, type Part, type Slot } from "./presentation";
import { Spinner } from "./values";
import "../../src/chat.css";

export function ChatLog({ label, endLabel = "To the newest message", ref, children, ...rest }: Part<HTMLDivElement> & { label: string; endLabel?: string | undefined }) {
  const [host, connect] = useElement(ref), [end, setEnd] = useState(true);
  const follow = useRef(true);
  useLayoutEffect(() => {
    const box = host.current!, list = box.firstElementChild!;
    let last = 0, mark: Element | undefined, place = 0;
    function note() {
      const rows = (list.querySelector(".kit-chat-list") ?? list).children;
      mark = rows[1] ?? rows[0]; place = mark?.getBoundingClientRect().top ?? 0;
    }
    function look() {
      const top = box.scrollTop, far = box.scrollHeight - top - box.clientHeight;
      if (far < 2 || top > last && far < 48) follow.current = true;
      else if (top < last) follow.current = false;
      setEnd(follow.current);
      last = top; note();
    }
    function resize() {
      if (follow.current) { box.scrollTop = box.scrollHeight; last = box.scrollTop; return; }
      const was = mark, at = place;
      note();
      if (was !== mark && was && list.contains(was)) {
        const moved = was.getBoundingClientRect().top - at;
        if (Math.abs(moved) > 1) { box.scrollTop += moved; last = box.scrollTop; note(); }
      }
    }
    const size = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(resize);
    resize(); size?.observe(list); size?.observe(box); box.addEventListener("scroll", look, { passive: true });
    return () => { size?.disconnect(); box.removeEventListener("scroll", look); };
  }, [host]);
  return <div className="kit-chat-frame"><div tabIndex={0} role="log" aria-label={label} {...part("kit-chat", rest)} ref={connect}>
    <div className="kit-chat-list">{children}</div></div>
    {!end && <KitButton look="icon" className="kit-chat-end" aria-label={endLabel} onClick={() => {
      follow.current = true; setEnd(true); host.current!.scrollTop = host.current!.scrollHeight;
    }}><DownIcon/></KitButton>}</div>;
}
export type BubbleProps = Omit<CardProps, "as" | "title" | "eyebrow" | "hint"> & {
  /** me: on the right, tinted. them: on the left. plain: the whole width, for long answers. */ from?: "me" | "them" | "plain" | undefined;
  author?: Slot; time?: Slot; lead?: Slot; /** Words are still coming. */ busy?: boolean | undefined; rootProps?: Part<HTMLElement> | undefined;
};
export function Bubble({ from = "them", author, time, lead, busy, rootProps, className, tone, ...rest }: BubbleProps) {
  return <article {...part("kit-bubble", rootProps)} data-from={from} aria-busy={busy || undefined}>
    {has(lead) && <span className="kit-bubble-lead">{lead}</span>}
    <div>{(has(author) || has(time)) && <div className="kit-bubble-by">{author}{has(time) && <small>{time}</small>}</div>}
      <Card {...rest} className={cls("kit-bubble-card", className)} as="div" tone={tone ?? (from === "me" ? "accent" : from === "plain" ? "ghost" : "plain")}/>
    </div></article>;
}
export type StepState = "waiting" | "running" | "done" | "failed";
type Words = Partial<Record<StepState, string>>;
const Said = /* @__PURE__ */ createContext<Words | undefined>(undefined);
function Mark({ state, labels }: { state: StepState; labels?: Words | undefined }) {
  const words = useContext(Said);
  return <span className="kit-trace-mark" data-state={state} role="img" aria-label={labels?.[state] ?? words?.[state] ?? state}>
    {state === "waiting" ? <span className="kit-dot" data-status="offline"/> : state === "running" ? <Spinner/> : state === "done" ? <CheckIcon/> : <CloseIcon/>}
  </span>;
}
export function Trace({ state, note, title, className, children, labels, ...rest }: Omit<Parameters<typeof Fold>[0], "badge"> & {
  state?: StepState | undefined; note?: Slot; labels?: Words | undefined;
}) {
  return <Said value={labels}><Fold {...rest} className={cls("kit-trace", className)} title={<>{state && <Mark state={state}/>}{title}</>}
    badge={has(note) && <small>{note}</small>}><ol>{children}</ol></Fold></Said>;
}
export function TraceStep(props: Omit<Part<HTMLLIElement>, "title"> & { title: Slot; href?: string | undefined; state?: StepState | undefined; /** How long it took, what it cost. */ note?: Slot; icon?: Slot; input?: Slot; output?: Slot; inputLabel?: Slot; outputLabel?: Slot; open?: boolean | undefined; labels?: Words | undefined }) {
  const { title, href, state = "done", note, icon, input, output, inputLabel = "Input", outputLabel = "Output", open, labels, children, ...rest } = props;
  const head = <>{has(icon) ? <span className="kit-trace-mark" data-state={state}>{icon}</span> : <Mark state={state} labels={labels}/>}{title}</>;
  const badge = has(note) && <small>{note}</small>;
  const code = (heading: Slot, body: Slot) => typeof body === "string" ? <CodeBlock title={heading}>{body}</CodeBlock> : body;
  return <li {...part("kit-step", rest)} aria-busy={state === "running" || undefined}>
    {has(input) || has(output) || has(children) ? <Fold open={open} title={head} badge={badge}>
      {has(input) && code(inputLabel, input)}{has(output) && code(outputLabel, output)}{children}</Fold> :
      <div className="kit-step-line"><span className="kit-title">{href ? <a href={href}>{head}</a> : head}</span>{badge}</div>}
  </li>;
}
export function CodeBlock(props: Omit<Part<HTMLElement>, "title"> & { title?: Slot; text?: string | undefined; copyLabel?: string | undefined; /** Line numbers. */ lines?: boolean | undefined; parts?: { code?: Part<HTMLElement> | undefined } | undefined }) {
  const { title, text, copyLabel = "Copy", lines, children, parts, ...rest } = props;
  const [copied, setCopied] = useState(false), [code, connect] = useElement(parts?.code?.ref), timer = useRef(0);
  const plain = text ?? (typeof children === "string" ? children : undefined);
  useLayoutEffect(() => () => window.clearTimeout(timer.current), []);
  async function copy() {
    try { await navigator.clipboard.writeText(plain ?? code.current?.textContent ?? ""); }
    catch { if (code.current) getSelection()?.selectAllChildren(code.current); return; }
    if (!code.current) return;
    setCopied(true); window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  }
  return <figure {...part("kit-code-block", rest)}><figcaption><span>{title}</span>
    <KitButton look="icon" aria-label={copyLabel} onClick={copy}>{copied ? <CheckIcon/> : <CopyIcon/>}</KitButton></figcaption>
    <pre tabIndex={0} data-lines={lines || undefined}><code {...parts?.code} ref={connect}>
      {lines && plain !== undefined ? plain.split("\n").map((line, i) => <span key={i}>{line + "\n"}</span>) : children ?? text}
    </code></pre></figure>;
}
export function Attachment(props: Omit<Part<HTMLDivElement>, "children"> & { name: string; note?: Slot; icon?: Slot; src?: string | undefined; /** Percent sent so far. */ progress?: number | undefined; onRemove?: (() => void) | undefined; removeLabel?: string | undefined }) {
  const { name, note, icon, src, progress, onRemove, removeLabel, style, ...rest } = props;
  return <div {...part("kit-attachment", rest)} style={progress === undefined ? style : css(style, { "--at": progress + "%" })} data-busy={progress !== undefined && progress < 100 || undefined}>
    {src ? <img src={src} alt="" loading="lazy"/> : icon}<span><strong>{name}</strong>{has(note) && <small>{note}</small>}</span>
    {onRemove && <KitButton look="icon" aria-label={removeLabel ?? "Remove " + name} onClick={() => onRemove()}><CloseIcon/></KitButton>}</div>;
}
export function ChatInput(props: Omit<Native<"textarea">, "value" | "onInput" | "children"> & {
  value: string; onInput: (value: string) => void; onSend: (value: string) => void; onStop?: (() => void) | undefined; busy?: boolean | undefined; label: string; sendLabel?: string | undefined; stopLabel?: string | undefined;
  /** Files and quotes above the text. */ above?: Slot; /** Buttons and a model picker under it. */ tools?: Slot; rootProps?: Part<HTMLDivElement> | undefined;
}) {
  const { value, onInput, onSend, onStop, busy, label, sendLabel, stopLabel, above, tools, rootProps, onKeyDown, onChange, ...rest } = props;
  const send = () => { const text = value.trim(); if (text && !busy && !rest.disabled) onSend(text); };
  return <InputGroup {...part("kit-chat-input", rootProps)}>{has(above) && <div className="kit-chat-above">{above}</div>}
    <textarea rows={1} data-grow="" aria-label={label} placeholder={label} {...rest} value={value}
      onChange={event => { onChange?.(event); if (!event.defaultPrevented) onInput(event.currentTarget.value); }}
      onKeyDown={event => {
        onKeyDown?.(event);
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229 && !event.defaultPrevented) {
          event.preventDefault(); send();
        }
      }}/>
    <div className="kit-chat-tools">{tools}
      {busy && onStop ? <KitButton look="solid" className="kit-chat-send" aria-label={stopLabel ?? "Stop"} onClick={() => onStop()}><i/></KitButton> :
        <KitButton look="solid" className="kit-chat-send" aria-label={sendLabel ?? "Send"} disabled={busy || rest.disabled || !value.trim()} onClick={send}><SendIcon/></KitButton>}
    </div></InputGroup>;
}
