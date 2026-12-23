// Reusable building blocks. Each one is a plain element with slots (props that take JSX) and CSS
// variables for its look, so a card in a popover, a chat bubble or an analytics tile share one
// implementation and differ only by data-tone and a few variables (kit.css documents them).
import { For, Show, children, createMemo, createUniqueId, onCleanup, onMount, splitProps, type JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import "./kit.css";

type Slot = JSX.Element;
type Look = { class?: string; style?: JSX.CSSProperties };
/** up / down also show as a sign or a word next to the colour. */
export type Tone = "up" | "down" | "flat";

export type CardProps = Look & {
  as?: "section" | "article" | "aside" | "div" | "li" | "form";
  /** plain: page surface, raised: lifted, glass: over content, ghost: no surface, accent: tinted. */
  tone?: "plain" | "raised" | "glass" | "ghost" | "accent";
  eyebrow?: Slot; title?: Slot; hint?: Slot; actions?: Slot; footer?: Slot; children?: Slot;
  level?: 2 | 3 | 4;
  label?: string;
  role?: JSX.HTMLAttributes<HTMLElement>["role"];
  onSubmit?: (event: SubmitEvent) => void;
};

export function CardHeader(props: Pick<CardProps, "eyebrow" | "title" | "hint" | "actions" | "level"> & { id?: string }) {
  // A slot is a getter: read once here, or its elements would be built for every read.
  const hint = children(() => props.hint), actions = children(() => props.actions);
  const filled = (slot: typeof hint) => slot.toArray().some(part => part || part === 0) || undefined;
  return <Show when={props.title || props.eyebrow || filled(actions)}>
    <header class="kit-card-head" data-hint={filled(hint)} data-actions={filled(actions)}>
      <div>
        <Show when={props.eyebrow}><span class="kit-eyebrow">{props.eyebrow}</span></Show>
        <Show when={props.title}><Dynamic component={`h${props.level ?? 3}`} id={props.id} class="kit-title">{props.title}</Dynamic></Show>
        <Show when={filled(hint)}><p class="kit-hint">{hint()}</p></Show>
      </div>
      <Show when={filled(actions)}><div class="kit-actions">{actions()}</div></Show>
    </header>
  </Show>;
}

export function Card(props: CardProps) {
  const id = createUniqueId();
  return <Dynamic component={props.as ?? "section"} class={"kit-card " + (props.class ?? "")} style={props.style}
    data-tone={props.tone ?? "plain"} role={props.role} onSubmit={props.onSubmit}
    aria-label={props.label} aria-labelledby={props.label || !props.title ? undefined : id}>
    <CardHeader {...props} id={id}/>
    {props.children}
    <Show when={props.footer}><footer class="kit-card-foot">{props.footer}</footer></Show>
  </Dynamic>;
}

/** A list whose rows stay: `by` names a row, and the row reads its newest data. <For> over new objects builds every row
 * again at each price, and then a click that began on the old button is lost and the keyboard loses its place. */
export function Each<T>(props: { of: readonly T[]; by: (item: T) => string | number; fallback?: Slot; children: (item: () => T) => Slot }) {
  const items = createMemo(() => new Map(props.of.map(item => [props.by(item), item] as const)));
  return <For each={[...items().keys()]} fallback={props.fallback}>{key => {
    let last = items().get(key)!;  // what a row still shows in the moment it goes away
    return props.children(() => last = items().get(key) ?? last);
  }}</For>;
}

/** A card whose body folds under its title (native details: keyboard and find-in-page work). */
export function FoldCard(props: Look & { title: Slot; badge?: Slot; open?: boolean; children?: Slot; tone?: CardProps["tone"]; ref?: (el: HTMLDetailsElement) => void }) {
  return <details class={"kit-card kit-fold " + (props.class ?? "")} style={props.style} data-tone={props.tone ?? "plain"} open={props.open} ref={props.ref}>
    <summary><span class="kit-title">{props.title}</span>{props.badge}<ChevronIcon/></summary>
    <div class="kit-fold-body">{props.children}</div>
  </details>;
}

/** Panel anchored to its trigger: under the bell, a ticket hint, a filter menu. Closes on Escape,
 * outside press or when focus leaves; focus returns to the trigger. */
export function Popover(props: Look & {
  open: boolean; onClose: () => void; label: string; align?: "start" | "end";
  trigger: Slot; children: Slot;
}) {
  let root!: HTMLDivElement;
  const open = createMemo(() => props.open);  // read in event handlers: a compound `open` must not start a computation there
  const close = (focus: boolean) => {
    if (!open()) return;
    props.onClose();
    if (focus) root.querySelector<HTMLElement>("button,a")?.focus();
  };
  onMount(() => {
    const press = (event: PointerEvent) => { if (!root.contains(event.target as Node)) close(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && open()) { event.stopPropagation(); close(true); } };
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("keydown", key, true);
    onCleanup(() => { document.removeEventListener("pointerdown", press, true); document.removeEventListener("keydown", key, true); });
  });
  return <div class="kit-popover" ref={root} data-align={props.align ?? "end"}
    onFocusOut={event => { const next = event.relatedTarget as Node | null; if (next && !root.contains(next)) close(false); }}>
    {props.trigger}
    <Show when={open()}>
      <PopoverPanel class={props.class} style={props.style} label={props.label}>{props.children}</PopoverPanel>
    </Show>
  </div>;
}

/** Opened low on the screen, the panel brings itself into view. */
function PopoverPanel(props: Look & { label: string; children: Slot }) {
  let panel!: HTMLDivElement;
  onMount(() => panel.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }));
  return <div ref={panel} class={"kit-popover-panel kit-card " + (props.class ?? "")} style={props.style} data-tone="glass" role="dialog" aria-label={props.label}>{props.children}</div>;
}

/** A window over the page, on the native dialog: what is behind it cannot be used, Escape closes it and the focus goes
 * back to where it came from. Without `onClose` only the program can close it. On a phone it rises from the bottom edge.
 * `inline`: while the window is closed its content stays in the page. */
type DialogProps = Look & { open: boolean; title: string; closeLabel: string; onClose?: () => void; inline?: boolean; children: Slot };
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
  return <dialog ref={dialog} class={"kit-dialog " + (props.class ?? "")} style={props.style} aria-labelledby={id} onCancel={event => { event.preventDefault(); close(); }}>
    <header class="kit-dialog-head"><h2 ref={title} class="kit-title" tabindex="-1" id={id}>{props.title}</h2>
      <Show when={onClose()}><KitButton look="icon" aria-label={props.closeLabel} onClick={close}><CloseIcon/></KitButton></Show></header>
    <div class="kit-dialog-body">{props.children}</div>
  </dialog>;
}

/** What has just happened, floating over any page; a reader says it when it is free. */
export function Toast(props: Look & { title: Slot; tone?: Tone; actions?: Slot; closeLabel: string; onClose: () => void; children?: Slot }) {
  return <div class={"kit-toast " + (props.class ?? "")} style={props.style} role="status"><span class="kit-dot" data-tone={props.tone ?? "flat"}/>
    <div><strong>{props.title}</strong><Show when={props.children}><p>{props.children}</p></Show></div>
    {props.actions}<KitButton look="icon" aria-label={props.closeLabel} onClick={props.onClose}><CloseIcon/></KitButton></div>;
}

/** Label + control + hint. The control is a slot, so any input, select or custom widget fits.
 * `for`: the control has this id, so its name is the label alone (use it when a button sits inside).
 * `bare`: the label stays for screen readers only. */
export function Field(props: Look & { label: Slot; hint?: Slot; tone?: Tone; icon?: Slot; suffix?: Slot; bare?: boolean; for?: string; children: Slot }) {
  return <Dynamic component={props.for ? "div" : "label"} class={"kit-field " + (props.class ?? "")} style={props.style} data-bare={props.bare || undefined}>
    <Dynamic component={props.for ? "label" : "span"} for={props.for} class="kit-field-label">{props.label}</Dynamic>
    <span class="kit-field-box"><Show when={props.icon}><span class="kit-field-icon" aria-hidden="true">{props.icon}</span></Show>
      {props.children}<Show when={props.suffix}><span class="kit-field-suffix">{props.suffix}</span></Show></span>
    <Show when={props.hint}><span class="kit-field-hint" data-tone={props.tone}>{props.hint}</span></Show>
  </Dynamic>;
}

export type Segment<T extends string> = { value: T; label: Slot; tone?: "up" | "down"; disabled?: boolean };
/** One choice out of a few. pills: separate buttons, track: one rail with a moving fill. */
export function Segments<T extends string>(props: Look & {
  label: string; options: readonly Segment<T>[]; value: T; onChange: (value: T) => void;
  look?: "pills" | "track"; fill?: boolean; disabled?: boolean;
  /** Equal columns, for more options than one row holds. */
  columns?: number;
}) {
  return <div class={"kit-segments " + (props.class ?? "")} style={{ ...props.style, ...(props.columns ? { "--columns": props.columns } : {}) }} role="group" aria-label={props.label}
    data-look={props.look ?? "pills"} data-fill={props.fill || undefined} data-columns={props.columns}>
    <For each={props.options}>{option => <button type="button" data-tone={option.tone} aria-pressed={props.value === option.value}
      disabled={props.disabled || option.disabled} onClick={() => props.onChange(option.value)}>{option.label}</button>}</For>
  </div>;
}

/** A number picked by dragging. `text` says the value in words when a bare number is not enough. */
export function Slider(props: Look & { label: string; value: number; min: number; max: number; step?: number; text?: string; onInput: (value: number) => void }) {
  const at = () => (props.value - props.min) / (props.max - props.min) * 100 + "%";
  return <label class={"kit-slider " + (props.class ?? "")} style={props.style}><span>{props.label}</span><output>{props.text ?? props.value}</output>
    <input type="range" aria-label={props.label} min={props.min} max={props.max} step={props.step ?? 1} value={props.value} aria-valuetext={props.text} style={{ "--at": at() }}
      onInput={event => props.onInput(event.currentTarget.valueAsNumber)}/></label>;
}

/** What just happened or what is wrong. down is announced at once, the rest politely. */
export function Message(props: Look & { tone?: Tone; children: Slot }) {
  return <p class={"kit-message " + (props.class ?? "")} style={props.style} data-tone={props.tone ?? "flat"} role={props.tone === "down" ? "alert" : "status"}>{props.children}</p>;
}

/** Dotted bar with a passing light while something is read. */
export function Wait(props: Look & { label?: string }) {
  return <Show when={props.label} fallback={<div class={"kit-wait " + (props.class ?? "")} style={props.style} aria-hidden="true"/>}>
    <div class="kit-waiting" role="status"><div class="kit-wait" aria-hidden="true"/><span>{props.label}</span></div>
  </Show>;
}

export function Stat(props: Look & { label: Slot; value: Slot; unit?: Slot; detail?: Slot; tone?: Tone; size?: "s" | "m" | "l" }) {
  return <div class={"kit-stat " + (props.class ?? "")} style={props.style} data-size={props.size ?? "m"}>
    <span class="kit-stat-label">{props.label}</span>
    <strong class="kit-stat-value" data-tone={props.tone}>{props.value}<Show when={props.unit}><small>{props.unit}</small></Show></strong>
    <Show when={props.detail}><small class="kit-stat-detail">{props.detail}</small></Show>
  </div>;
}

export function Badge(props: Look & { tone?: Tone | "accent"; children: Slot }) {
  return <span class={"kit-badge " + (props.class ?? "")} style={props.style} data-tone={props.tone ?? "flat"}>{props.children}</span>;
}

export function StatusDot(props: { status: "online" | "busy" | "offline" }) {
  return <span class="kit-dot" data-status={props.status} aria-hidden="true"/>;
}

/** Dotted strip with a light sweep while `busy`. */
export function DotStrip(props: Look & { busy?: boolean }) {
  return <div class={"kit-dots " + (props.class ?? "")} style={props.style} data-busy={props.busy || undefined} aria-hidden="true"/>;
}

/** LED-style meter: a strip of dots lit up to `value` (0..100). `split` lights the rest in the
 * second colour (buyers / sellers), `at` marks one point on the scale (price in its day range). */
export function DotMeter(props: Look & { value: number; label: string; split?: boolean; at?: boolean }) {
  // Whole percents: a border moving by a fraction of a dot makes the dots blink. No value yet: grey dots, same place.
  const empty = () => !Number.isFinite(props.value);
  const value = () => empty() ? 50 : Math.round(Math.min(100, Math.max(0, props.value)));
  return <div class={"kit-meter " + (props.class ?? "")} role="meter" aria-label={props.label} aria-valuemin={0} aria-valuemax={100}
    aria-valuenow={empty() ? undefined : value()} data-empty={empty() || undefined} data-split={props.split || undefined} data-at={props.at || undefined} style={{ ...props.style, "--at": value() + "%" }}/>;
}

export function Empty(props: { title: Slot; children?: Slot }) {
  return <div class="kit-empty"><strong>{props.title}</strong>{props.children}</div>;
}

type ButtonLook = {
  /** solid: the main action, chip: small and repeated, tile: a choice with a picture, text: a bare link. */
  look?: "solid" | "soft" | "quiet" | "icon" | "chip" | "tile" | "text"; tone?: "up" | "down";
};
export function KitButton(props: JSX.ButtonHTMLAttributes<HTMLButtonElement> & ButtonLook & { busy?: boolean }) {
  const [own, rest] = splitProps(props, ["look", "tone", "class", "busy"]);
  return <button type="button" {...rest} class={"kit-button " + (own.class ?? "")} data-look={own.look ?? "soft"} data-tone={own.tone} aria-busy={own.busy || undefined}/>;
}
/** The same looks for a link; `arrow` marks the way to another page. */
export function KitLink(props: JSX.AnchorHTMLAttributes<HTMLAnchorElement> & ButtonLook & { arrow?: boolean }) {
  const [own, rest] = splitProps(props, ["look", "tone", "class", "arrow", "children"]);
  return <a {...rest} class={"kit-button " + (own.class ?? "")} data-look={own.look ?? "text"} data-tone={own.tone}>{own.children}<Show when={own.arrow}><span aria-hidden="true">→</span></Show></a>;
}

const icon = (d: string) => () => <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor"
  stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d}/></svg>;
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

export { TextField, type TextFieldProps } from "./TextField";
