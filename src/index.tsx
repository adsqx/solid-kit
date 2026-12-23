// Reusable building blocks. Each one is a plain element with slots (props that take JSX) and CSS
// variables for its look, so a card in a popover, a chat bubble or an analytics tile share one
// implementation and differ only by data-tone and a few variables (kit.css documents them).
import { For, Show, children, createMemo, createUniqueId, onCleanup, onMount, splitProps, type JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import { part, styleWith, type Part } from "./presentation";
import "./kit.css";

type Slot = JSX.Element;
type Look = { class?: string; classList?: Record<string, boolean | undefined>; style?: JSX.CSSProperties };
const cls = (base: string, value?: string) => value ? base + " " + value : base;
/** up / down also show as a sign or a word next to the colour. */
export type Tone = "up" | "down" | "flat";

export type CardParts = { header?: Part<HTMLElement>; title?: Part<HTMLHeadingElement>; hint?: Part<HTMLParagraphElement>; actions?: Part<HTMLDivElement>; footer?: Part<HTMLElement> };
export type CardProps = Omit<Part<HTMLElement>, "title" | "children"> & {
  parts?: CardParts;
  as?: "section" | "article" | "aside" | "div" | "li" | "form";
  /** plain: page surface, raised: lifted, glass: over content, ghost: no surface, accent: tinted. */
  tone?: "plain" | "raised" | "glass" | "ghost" | "accent";
  eyebrow?: Slot; title?: Slot; hint?: Slot; actions?: Slot; footer?: Slot; children?: Slot;
  level?: 2 | 3 | 4;
  label?: string;
  role?: JSX.HTMLAttributes<HTMLElement>["role"];
};

export function CardHeader(props: Pick<CardProps, "eyebrow" | "title" | "hint" | "actions" | "level" | "parts"> & { id?: string }) {
  // A slot is a getter: read once here, or its elements would be built for every read.
  const hint = children(() => props.hint), actions = children(() => props.actions);
  const filled = (slot: typeof hint) => slot.toArray().some(part => part || part === 0) || undefined;
  return <Show when={props.title || props.eyebrow || filled(actions) || filled(hint)}>
    <header {...part("kit-card-head", () => props.parts?.header)} data-hint={filled(hint)} data-actions={filled(actions)}>
      <div>
        <Show when={props.eyebrow}><span class="kit-eyebrow">{props.eyebrow}</span></Show>
        <Show when={props.title}><Dynamic component={`h${props.level ?? 3}`} {...part("kit-title", () => props.parts?.title)} id={props.id}>{props.title}</Dynamic></Show>
        <Show when={filled(hint)}><p {...part("kit-hint", () => props.parts?.hint)}>{hint()}</p></Show>
      </div>
      <Show when={filled(actions)}><div {...part("kit-actions", () => props.parts?.actions)}>{actions()}</div></Show>
    </header>
  </Show>;
}

export function Card(props: CardProps) {
  const id = createUniqueId();
  const [own, attrs] = splitProps(props, ["as", "tone", "eyebrow", "title", "hint", "actions", "footer", "children", "label", "level", "parts", "aria-label", "aria-labelledby"]);
  return <Dynamic component={own.as ?? "section"} {...part("kit-card", () => attrs)}
    data-tone={own.tone ?? "plain"}
    aria-label={own["aria-label"] ?? own.label}
    aria-labelledby={own["aria-labelledby"] ?? (own["aria-label"] || own.label || !own.title ? undefined : id)}>
    <CardHeader {...own} id={id}/>
    {own.children}
    <Show when={own.footer}><footer {...part("kit-card-foot", () => own.parts?.footer)}>{own.footer}</footer></Show>
  </Dynamic>;
}

/** A list whose rows stay: `by` names a row, and the row reads its newest data. <For> over new objects builds every row
 * again at each price, and then a click that began on the old button is lost and the keyboard loses its place. */
export function Each<T>(props: { of: readonly T[]; by: (item: T) => string | number; fallback?: Slot; children: (item: () => T) => Slot }) {
  const items = createMemo(() => new Map(props.of.map(item => [props.by(item), item] as const)));
  const keys = createMemo(() => [...items().keys()], [], {
    equals: (a, b) => a.length === b.length && a.every((key, index) => key === b[index]),
  });
  return <For each={keys()} fallback={props.fallback}>{key => {
    // All keys share the snapshot, but only changed item identities notify their
    // consumers. Hold the last item while Solid disposes a departing row.
    const value = createMemo<T>(last => items().get(key) ?? last, items().get(key)!);
    return props.children(value);
  }}</For>;
}

/** A card whose body folds under its title (native details: keyboard and find-in-page work). */
export function FoldCard(props: Omit<JSX.DetailsHtmlAttributes<HTMLDetailsElement>, "title"> & { title: Slot; badge?: Slot; tone?: CardProps["tone"]; parts?: { summary?: Part<HTMLElement>; body?: Part<HTMLDivElement> } }) {
  const [o, attrs] = splitProps(props, ["title","badge","tone","children","parts"]);
  return <details {...part("kit-card kit-fold", () => attrs)} data-tone={o.tone ?? "plain"}>
    <summary {...o.parts?.summary}><span class="kit-title">{o.title}</span>{o.badge}<ChevronIcon/></summary>
    <div {...part("kit-fold-body", () => o.parts?.body)}>{o.children}</div>
  </details>;
}

/** Panel anchored to its trigger: under the bell, a ticket hint, a filter menu. Closes on Escape,
 * outside press or when focus leaves; focus returns to the trigger. */
export function Popover(props: Look & {
  open: boolean; onClose: () => void; label: string; align?: "start" | "end";
  trigger: Slot; children: Slot; panelId?: string;
  rootProps?: Part<HTMLDivElement>; panelProps?: Part<HTMLDivElement>;
}) {
  let root!: HTMLDivElement;
  const rootAttrs = part("kit-popover", () => props.rootProps);
  const [rootHandlers, rootRest] = splitProps(rootAttrs, ["ref","onFocusOut"]);
  const open = createMemo(() => props.open);  // read in event handlers: a compound `open` must not start a computation there
  const close = (focus: boolean) => {
    if (!open()) return;
    props.onClose();
    if (focus) root.querySelector<HTMLElement>("button,a")?.focus();
  };
  onMount(() => {
    const press = (event: PointerEvent) => { if (!root.contains(event.target as Node)) close(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && open() && root.contains(event.target as Node)) { event.stopPropagation(); close(true); } };
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("keydown", key, true);
    onCleanup(() => { document.removeEventListener("pointerdown", press, true); document.removeEventListener("keydown", key, true); });
  });
  return <div {...rootRest} ref={element => { root = element; if (typeof rootHandlers.ref === "function") rootHandlers.ref(element); }} data-align={props.align ?? "end"}
    onFocusOut={event => {
      if (typeof rootHandlers.onFocusOut === "function") rootHandlers.onFocusOut(event);
      else if (rootHandlers.onFocusOut) rootHandlers.onFocusOut[0](rootHandlers.onFocusOut[1], event);
      const next = event.relatedTarget as Node | null;
      if (!event.defaultPrevented && next && !root.contains(next)) close(false);
    }}>
    {props.trigger}
    <Show when={open()}>
      <PopoverPanel id={props.panelId} attrs={props.panelProps} class={props.class} classList={props.classList} style={props.style} label={props.label}>{props.children}</PopoverPanel>
    </Show>
  </div>;
}

/** Opened low on the screen, the panel brings itself into view. */
function PopoverPanel(props: Look & { label: string; children: Slot; id?: string; attrs?: Part<HTMLDivElement> }) {
  let panel!: HTMLDivElement;
  onMount(() => panel.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }));
  const [own, rest] = splitProps(part("kit-popover-panel kit-card", () => props.attrs), ["class", "classList", "style", "ref"]);
  return <div {...rest} ref={element => { panel = element; if (typeof own.ref === "function") own.ref(element); }}
    id={props.id ?? rest.id} class={cls(own.class ?? "", props.class)} classList={props.classList ?? own.classList} style={props.style ?? own.style} data-tone="glass" role="dialog" aria-label={props.label}>{props.children}</div>;
}

/** A window over the page, on the native dialog: what is behind it cannot be used, Escape closes it and the focus goes
 * back to where it came from. Without `onClose` only the program can close it. On a phone it rises from the bottom edge.
 * `inline`: while the window is closed its content stays in the page. */
export type DialogProps = Omit<JSX.DialogHtmlAttributes<HTMLDialogElement>, "open" | "title" | "onClose"> & { parts?: { heading?: Part<HTMLHeadingElement>; header?: Part<HTMLElement>; body?: Part<HTMLDivElement> }; open: boolean; title: string; closeLabel: string; onClose?: () => void; inline?: boolean; children: Slot };
export function Dialog(props: DialogProps) {
  return <Show when={props.open} fallback={props.inline ? props.children : undefined}><OpenDialog {...props}/></Show>;
}

function OpenDialog(props: DialogProps) {
  let dialog!: HTMLDialogElement, title!: HTMLHeadingElement, opener: HTMLElement | null = null;
  const id = createUniqueId();
  onMount(() => {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    title.focus({ preventScroll: true });
  });
  onCleanup(() => { if (dialog.open) dialog.close(); });
  const onClose = createMemo(() => props.onClose);  // read in event handlers: a conditional handler must not start a computation there
  const close = () => {
    const leave = onClose();
    if (!leave) return;
    dialog.close();
    leave();
    queueMicrotask(() => { if (opener?.isConnected) opener.focus({ preventScroll: true }); });
  };
  const [, attrs] = splitProps(props, ["open", "title", "closeLabel", "onClose", "inline", "children", "onCancel", "ref", "parts"]);
  const [head, heading] = splitProps(part("kit-title", () => props.parts?.heading), ["ref"]);
  return <dialog {...part("kit-dialog", () => attrs)} ref={element => {
    dialog = element; if (typeof props.ref === "function") props.ref(element);
  }} aria-labelledby={attrs["aria-labelledby"] ?? id} onCancel={event => {
    if (typeof props.onCancel === "function") props.onCancel(event);
    else if (props.onCancel) props.onCancel[0](props.onCancel[1], event);
    if (!event.defaultPrevented) { event.preventDefault(); close(); }
  }}>
    <header {...part("kit-dialog-head", () => props.parts?.header)}><h2 {...heading} ref={element => {
      title = element; if (typeof head.ref === "function") head.ref(element);
    }} tabindex="-1" id={id}>{props.title}</h2>
      <Show when={onClose()}><KitButton look="icon" aria-label={props.closeLabel} onClick={close}><CloseIcon/></KitButton></Show></header>
    <div {...part("kit-dialog-body", () => props.parts?.body)}>{props.children}</div>
  </dialog>;
}

/** What has just happened, floating over any page; a reader says it when it is free. */
export function Toast(props: Omit<Part<HTMLDivElement>, "title" | "onClose"> & { title: Slot; tone?: Tone; actions?: Slot; closeLabel: string; onClose: () => void; parts?: { content?: Part<HTMLDivElement>; close?: JSX.ButtonHTMLAttributes<HTMLButtonElement> } }) {
  const [o, attrs] = splitProps(props, ["title", "tone", "actions", "closeLabel", "onClose", "children", "parts"]);
  return <div role="status" {...part("kit-toast", () => attrs)}><span class="kit-dot" data-tone={o.tone ?? "flat"}/>
    <div {...o.parts?.content}><strong>{o.title}</strong><Show when={o.children}><p>{o.children}</p></Show></div>
    {o.actions}<KitButton look="icon" {...o.parts?.close} aria-label={o.closeLabel} onClick={o.onClose}><CloseIcon/></KitButton></div>;
}

/** Label + control + hint. The control is a slot, so any input, select or custom widget fits.
 * `for`: the control has this id, so its name is the label alone (use it when a button sits inside).
 * `bare`: the label stays for screen readers only. */
export function Field(props: Omit<Part<HTMLElement>, "for"> & { label: Slot; hint?: Slot; tone?: Tone; icon?: Slot; suffix?: Slot; bare?: boolean; for?: string; parts?: { label?: Part<HTMLElement>; box?: Part<HTMLSpanElement>; hint?: Part<HTMLSpanElement> } }) {
  const [o, attrs] = splitProps(props, ["label", "hint", "tone", "icon", "suffix", "bare", "for", "children", "parts", "ref"]);
  return <Dynamic component={o.for ? "div" : "label"} {...part("kit-field", () => attrs)} ref={(element: HTMLElement) => { if (typeof o.ref === "function") o.ref(element); }} data-bare={o.bare || undefined}>
    <Dynamic component={o.for ? "label" : "span"} {...part("kit-field-label", () => o.parts?.label)} for={o.for}>{o.label}</Dynamic>
    <span {...part("kit-field-box", () => o.parts?.box)}><Show when={o.icon}><span class="kit-field-icon" aria-hidden="true">{o.icon}</span></Show>
      {o.children}<Show when={o.suffix}><span class="kit-field-suffix">{o.suffix}</span></Show></span>
    <Show when={o.hint}><span {...part("kit-field-hint", () => o.parts?.hint)} data-tone={o.tone}>{o.hint}</span></Show>
  </Dynamic>;
}

export type Segment<T extends string> = { value: T; label: Slot; tone?: "up" | "down"; disabled?: boolean };
/** One choice out of a few. pills: separate buttons, track: one rail with a moving fill. */
export function Segments<T extends string>(props: Omit<Part<HTMLDivElement>, "onChange" | "children"> & {
  label: string; options: readonly Segment<T>[]; value: T; onChange: (value: T) => void;
  look?: "pills" | "track"; fill?: boolean; disabled?: boolean;
  columns?: number;
  optionProps?: (option: Segment<T>) => Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onClick" | "disabled">;
}) {
  const [o, attrs] = splitProps(props, ["label", "options", "value", "onChange", "look", "fill", "disabled", "columns", "style", "optionProps"]);
  return <div {...part("kit-segments", () => attrs)} style={o.columns ? styleWith(o.style, "--columns", String(o.columns)) : o.style} role="group" aria-label={o.label}
    data-look={o.look ?? "pills"} data-fill={o.fill || undefined} data-columns={o.columns}>
    <For each={o.options}>{option => <button type="button" {...o.optionProps?.(option)} data-tone={option.tone} aria-pressed={o.value === option.value}
      disabled={o.disabled || option.disabled} onClick={() => o.onChange(option.value)}>{option.label}</button>}</For>
  </div>;
}

/** A number picked by dragging. `text` says the value in words when a bare number is not enough. */
export function Slider(props: Omit<Part<HTMLLabelElement>, "onInput" | "children"> & {
  label: string; value: number; min: number; max: number; step?: number; text?: string; onInput: (value: number) => void;
  inputProps?: Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "min" | "max" | "step" | "onInput">;
  labelProps?: Part<HTMLSpanElement>; outputProps?: JSX.OutputHTMLAttributes<HTMLOutputElement>;
}) {
  const [o, attrs] = splitProps(props, ["label", "value", "min", "max", "step", "text", "onInput", "inputProps", "labelProps", "outputProps"]);
  const at = () => (o.max > o.min ? (o.value - o.min) / (o.max - o.min) * 100 : 0) + "%";
  return <label {...part("kit-slider", () => attrs)}><span {...o.labelProps}>{o.label}</span><output {...o.outputProps}>{o.text ?? o.value}</output>
    <input {...o.inputProps} type="range" aria-label={o.inputProps?.["aria-label"] ?? o.label} min={o.min} max={o.max} step={o.step ?? 1}
      value={o.value} aria-valuetext={o.text} style={styleWith(o.inputProps?.style, "--at", at())}
      onInput={event => o.onInput(event.currentTarget.valueAsNumber)}/></label>;
}

/** What just happened or what is wrong. down is announced at once, the rest politely. */
export function Message(props: Part<HTMLParagraphElement> & { tone?: Tone }) {
  const [o, attrs] = splitProps(props, ["tone"]);
  return <p role={o.tone === "down" ? "alert" : "status"} {...part("kit-message", () => attrs)} data-tone={o.tone ?? "flat"}/>;
}

/** Dotted bar with a passing light while something is read. */
export function Wait(props: Part<HTMLDivElement> & { label?: string }) {
  const [o, attrs] = splitProps(props, ["label", "children"]);
  return <Show when={o.label} fallback={<div aria-hidden="true" {...part("kit-wait", () => attrs)} />}>
    <div role="status" {...part("kit-waiting", () => attrs)}><div class="kit-wait" aria-hidden="true"/><span>{o.label}</span></div>
  </Show>;
}

export function Stat(props: Omit<Part<HTMLDivElement>, "children"> & { label: Slot; value: Slot; unit?: Slot; detail?: Slot; tone?: Tone; size?: "s" | "m" | "l"; parts?: { label?: Part<HTMLSpanElement>; value?: Part<HTMLElement>; detail?: Part<HTMLElement> } }) {
  const [o, attrs] = splitProps(props, ["label", "value", "unit", "detail", "tone", "size", "parts"]);
  return <div {...part("kit-stat", () => attrs)} data-size={o.size ?? "m"}>
    <span {...part("kit-stat-label", () => o.parts?.label)}>{o.label}</span>
    <strong {...part("kit-stat-value", () => o.parts?.value)} data-tone={o.tone}>{o.value}<Show when={o.unit}><small>{o.unit}</small></Show></strong>
    <Show when={o.detail}><small {...part("kit-stat-detail", () => o.parts?.detail)}>{o.detail}</small></Show>
  </div>;
}

export function Badge(props: Part<HTMLSpanElement> & { tone?: Tone | "accent" }) {
  const [o, attrs] = splitProps(props, ["tone"]);
  return <span {...part("kit-badge", () => attrs)} data-tone={o.tone ?? "flat"}/>;
}

export function StatusDot(props: Part<HTMLSpanElement> & { status: "online" | "busy" | "offline" }) {
  const [o, attrs] = splitProps(props, ["status"]);
  return <span aria-hidden="true" {...part("kit-dot", () => attrs)} data-status={o.status}/>;
}

/** Dotted strip with a light sweep while `busy`. */
export function DotStrip(props: Omit<Part<HTMLDivElement>, "children"> & { busy?: boolean }) {
  const [o, attrs] = splitProps(props, ["busy"]);
  return <div aria-hidden="true" {...part("kit-dots", () => attrs)} data-busy={o.busy || undefined}/>;
}

/** LED-style meter: a strip of dots lit up to `value` (0..100). `split` lights the rest in the
 * second colour (buyers / sellers), `at` marks one point on the scale (price in its day range). */
export function DotMeter(props: Omit<Part<HTMLDivElement>, "children"> & { value: number; label: string; split?: boolean; at?: boolean }) {
  // Whole percents: a border moving by a fraction of a dot makes the dots blink.
  const [o, attrs] = splitProps(props, ["value", "label", "split", "at", "style"]);
  const empty = () => !Number.isFinite(o.value);
  const value = () => empty() ? 50 : Math.round(Math.min(100, Math.max(0, o.value)));
  return <div {...part("kit-meter", () => attrs)} role="meter" aria-label={o.label} aria-valuemin={0} aria-valuemax={100}
    aria-valuenow={empty() ? undefined : value()} data-empty={empty() || undefined} data-split={o.split || undefined} data-at={o.at || undefined} style={styleWith(o.style, "--at", value() + "%")}/>;
}

export function Empty(props: Omit<Part<HTMLDivElement>, "title"> & { title: Slot }) {
  const [o, attrs] = splitProps(props, ["title", "children"]);
  return <div {...part("kit-empty", () => attrs)}><strong>{o.title}</strong>{o.children}</div>;
}

type ButtonLook = {
  /** solid: the main action, chip: small and repeated, tile: a choice with a picture, text: a bare link. */
  look?: "solid" | "soft" | "quiet" | "icon" | "chip" | "tile" | "text"; tone?: "up" | "down";
};
export function KitButton(props: JSX.ButtonHTMLAttributes<HTMLButtonElement> & ButtonLook & { busy?: boolean }) {
  const [own, rest] = splitProps(props, ["look", "tone", "class", "classList", "busy", "aria-busy"]);
  return <button type="button" {...rest} class={"kit-button " + (own.class ?? "")} data-look={own.look ?? "soft"} data-tone={own.tone} aria-busy={own.busy || own["aria-busy"]} classList={own.classList}/>;
}
/** The same looks for a link; `arrow` marks the way to another page. */
export function KitLink(props: JSX.AnchorHTMLAttributes<HTMLAnchorElement> & ButtonLook & { arrow?: boolean }) {
  const [own, rest] = splitProps(props, ["look", "tone", "class", "classList", "arrow", "children"]);
  return <a {...rest} class={"kit-button " + (own.class ?? "")} classList={own.classList} data-look={own.look ?? "text"} data-tone={own.tone}>{own.children}<Show when={own.arrow}><span aria-hidden="true">→</span></Show></a>;
}

const icon = (d: string) => (attrs: JSX.SvgSVGAttributes<SVGSVGElement>) => <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor"
  stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" {...attrs}><path d={d}/></svg>;
export const ChevronIcon = icon("M4 6.2L8 10l4-3.8");
export const CloseIcon = icon("M3.5 3.5l9 9m0-9l-9 9");
export const SendIcon = icon("M8 13V3M3.8 7.2L8 3l4.2 4.2");
export const DownIcon = icon("M8 3v10M3.8 8.8L8 13l4.2-4.2");
export const StarIcon = icon("M8 2l1.8 3.8 4.1.5-3 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1-3-2.9 4.1-.5z");
export const AlertIcon = icon("M6.6 13.3a1.5 1.5 0 0 0 2.8 0M12 6.2a4 4 0 0 0-8 0c0 3.4-1.4 4-1.4 5.2h10.8C13.4 10.2 12 9.6 12 6.2Z");
export const PlusIcon = icon("M8 3v10M3 8h10");
export const CheckIcon = icon("M3.2 8.6l3 3 6.6-7");
export const RefreshIcon = icon("M13.3 7.4a5.4 5.4 0 1 0-1.5 4M13.3 2.8v4.6H8.7");
export const SearchIcon = icon("M7 11.6a4.6 4.6 0 1 0 0-9.2 4.6 4.6 0 0 0 0 9.2M10.4 10.4l3.4 3.4");
export const InboxIcon = icon("M2.5 9.5h3l1 1.8h3l1-1.8h3M4 3.5h8l1.5 6v3.5h-11V9.5z");
export const SlidersIcon = icon("M2.5 5h6m3 0h2M2.5 11h2m3 0h6M10 3.4v3.2M6 9.4v3.2");
export const CopyIcon = icon("M6 6h7v7H6zM10 6V3H3v7h3");
export { Fact, Facts, Row, Rows, Table } from "./data";
export { Avatar, Coin } from "./Coin";
export { drawn as coinMarks } from "./coins";
export { LineChart, type ChartPoint } from "./LineChart";
export { RingDial, type Share } from "./RingDial";

export { FormField, TextField, TextAreaField, SelectField, type FieldParts, type TextFieldProps, type TextAreaFieldProps, type SelectFieldProps } from "./TextField";

export { Notifications, type NotificationsProps, type Notice } from "./Notifications";
export * from "./interactive";
