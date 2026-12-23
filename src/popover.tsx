// A card that opens next to something. One element and one set of rules for a bell, a filter, a date picker, a hover card.
import { Show, createMemo, createSignal, createUniqueId, onCleanup, onMount, splitProps, untrack, type JSX } from "solid-js";
import { float, layer, type Align, type Placement, type Side } from "./layer";
import { bag, cls, give, invoke, once, root, type Look, type Part, type Slot } from "./presentation";
import "./card.css";
import "./popover.css";

/** What a trigger needs to open a panel and to say so: spread it on any button. */
export type TriggerProps = { onClick: (event: MouseEvent) => void; "aria-expanded": boolean; "aria-controls": string | undefined; "aria-haspopup": "dialog" | "menu" };
export type PopoverProps = Look & {
  /** Leave `open` out and the panel opens itself: `trigger={t => <KitButton {...t}>Filter</KitButton>}`. */
  open?: boolean | undefined; onClose?: (() => void) | undefined; onOpenChange?: ((open: boolean) => void) | undefined;
  label: string; align?: Align | undefined; side?: Side | undefined; gap?: number | undefined;
  trigger: Slot | ((trigger: TriggerProps) => Slot); children: Slot | ((close: () => void) => Slot); panelId?: string | undefined;
  rootProps?: Part<HTMLDivElement> | undefined; panelProps?: Part<HTMLDivElement> | undefined;
};
/** A slot, or a function that makes one from what it is given. */
const fill = <A,>(slot: Slot | ((given: A) => Slot), given: A) => typeof slot === "function" && slot.length ? untrack(() => (slot as (given: A) => Slot)(given)) : slot as Slot;
/** Panel anchored to its trigger: under the bell, a ticket hint, a filter menu. Closes on Escape,
 * outside press or when focus leaves; focus returns to the trigger. */
export function Popover(props: PopoverProps) {
  let host!: HTMLDivElement;
  const id = createUniqueId(), [shown, show] = createSignal(false), opener = once(props, "trigger");
  const open = createMemo(() => props.open ?? shown());  // read in event handlers: a compound `open` must not start a computation there
  const set = (next: boolean) => { show(next); props.onOpenChange?.(next); if (!next) props.onClose?.(); };
  const close = (focus: boolean) => {
    if (!open()) return;
    set(false);
    if (focus) host.querySelector<HTMLElement>("button,a")?.focus();
  };
  const [own, rest] = splitProps(bag(props, "rootProps"), ["ref", "onFocusOut"]), attrs = root("kit-popover", rest);
  const trigger: TriggerProps = {
    onClick: event => { if (!event.defaultPrevented) set(!open()); }, "aria-haspopup": "dialog",
    get "aria-expanded"() { return open(); }, get "aria-controls"() { return open() ? props.panelId ?? id : undefined; },
  };
  return <div {...attrs} ref={element => { host = element; give(own.ref, element); }}
    onFocusOut={event => {
      invoke(own.onFocusOut, event);
      const next = event.relatedTarget as Node | null;
      if (!event.defaultPrevented && next && !host.contains(next)) close(false);
    }}>
    {fill(opener(), trigger)}
    <Show when={open()}>
      <Panel anchor={() => host} placement={() => ({ side: props.side, align: props.align ?? "end", gap: props.gap ?? 10 })} inside={node => host.contains(node)} onClose={why => close(why === "escape")}
        attrs={props.panelProps} id={props.panelId ?? id} class={props.class} classList={props.classList} style={props.style} label={props.label}>
        {fill(props.children, () => close(true))}
      </Panel>
    </Show>
  </div>;
}

/** The floating card itself, for a block that opens its own way. */
export function Panel(props: Look & {
  anchor: Parameters<typeof float>[1]; placement: () => Placement; inside?: ((node: Node) => boolean) | undefined; onClose: (why: "escape" | "outside") => void;
  label?: string | undefined; role?: JSX.HTMLAttributes<HTMLDivElement>["role"]; id?: string | undefined; attrs?: Part<HTMLDivElement> | undefined; children: Slot;
}) {
  let panel!: HTMLDivElement;
  const [own, rest] = splitProps(bag(props, "attrs"), ["class", "classList", "style", "ref"]);
  onMount(() => {
    layer({ inside: node => panel.contains(node) || Boolean(props.inside?.(node)), close: why => props.onClose(why) });
    float(panel, props.anchor, props.placement);
  });
  return <div data-tone="raised" {...rest} ref={element => { panel = element; give(own.ref, element); }} id={props.id ?? rest.id} class={cls(cls("kit-popover-panel kit-card", own.class), props.class)}
    classList={props.classList ?? own.classList} style={props.style ?? own.style} role={props.role ?? "dialog"} aria-label={props.label}>{props.children}</div>;
}

let last = 0;
type HoverProps = { children: Slot; side?: Side | undefined; align?: Align | undefined; delay?: number | undefined };
/** Opens while the pointer or the keyboard is on the first element of the slot. The events are Solid's delegated ones and the
 * wrapper has no box, so a table with a thousand hints costs a thousand plain elements. */
function hover(props: HoverProps, stay: boolean, panel: (open: { anchor: () => Element | null; close: () => void; hold: () => void; leave: () => void }) => Slot) {
  let host!: HTMLSpanElement, timer = 0;
  const [open, set] = createSignal(false), anchor = () => host.firstElementChild;
  const later = (next: boolean, wait: number) => { clearTimeout(timer); timer = window.setTimeout(() => { if (!next && open()) last = performance.now(); set(next); }, wait); };
  onCleanup(() => clearTimeout(timer));
  const leave = () => later(false, stay ? 160 : 60), hold = () => clearTimeout(timer), close = () => { clearTimeout(timer); set(false); };
  const within = (event: MouseEvent | FocusEvent) => event.relatedTarget instanceof Node && host.contains(event.relatedTarget);
  return <span class="kit-hover" ref={host}
    onPointerOver={event => { if (event.pointerType !== "touch" && !open()) later(true, performance.now() - last < 300 ? 0 : props.delay ?? 450); else if (stay) hold(); }}
    onPointerOut={event => { if (!within(event)) leave(); }} onPointerDown={() => { if (!stay) close(); }}
    onFocusIn={event => { if (event.target.matches(":focus-visible")) later(true, 0); }} onFocusOut={event => { if (!within(event)) leave(); }}>
    {props.children}<Show when={open()}>{panel({ anchor, close, hold, leave })}</Show></span>;
}

/** A few words about a control. The control keeps its own name; a reader hears the words after it. */
export function Tooltip(props: HoverProps & Look & { text: Slot }) {
  return hover(props, false, open => {
    const id = createUniqueId();
    let tip!: HTMLSpanElement;
    onMount(() => {
      const target = open.anchor(), before = target?.getAttribute("aria-describedby");
      target?.setAttribute("aria-describedby", cls(id, before ?? undefined));
      onCleanup(() => { if (before) target?.setAttribute("aria-describedby", before); else target?.removeAttribute("aria-describedby"); });
      layer({ inside: () => false, close: open.close });
      float(tip, open.anchor, () => ({ side: props.side ?? "top", align: props.align ?? "center" }));
    });
    return <span role="tooltip" id={id} ref={tip} class={cls("kit-tooltip", props.class)} classList={props.classList} style={props.style}>{props.text}</span>;
  });
}
/** A card with more about a link or a name; the pointer may move onto it. Never the only way to what it says. */
export function HoverCard(props: HoverProps & Look & { card: Slot; label: string }) {
  return hover(props, true, open => <Panel anchor={open.anchor} placement={() => ({ side: props.side, align: props.align ?? "center", gap: 8 })} onClose={open.close}
    class={props.class} classList={props.classList} style={props.style} label={props.label}>{props.card}</Panel>);
}
