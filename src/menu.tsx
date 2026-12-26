// Menus: under a button, under the pointer, in a bar, inside another menu. One panel, one set of keys.
import { Show, createContext, createSignal, createUniqueId, flag, onCleanup, onMount, splitProps, useContext, watch, type JSX } from "#solid";
import { KitButton } from "./button";
import { Each } from "./each";
import { CheckIcon, NextIcon } from "./icons";
import { left, type Align, type Placement } from "./layer";
import { Panel } from "./popover";
import { bag, cls, give, invoke, root, slot, type Data, type Part, type Slot } from "./presentation";
import "./list.css";

type NativeButton = JSX.ButtonHTMLAttributes<HTMLButtonElement>;
const MenuContext = createContext<() => void>(() => {}), BarContext = createContext(false);

/** The open menu: arrows, Home, End and letters move, Escape and a press outside close. */
function MenuPanel(props: { id?: string | undefined; label: string; anchor: Parameters<typeof Panel>[0]["anchor"]; placement: () => Placement; inside?: ((node: Node) => boolean) | undefined; last?: boolean | undefined; still?: boolean | undefined; sub?: boolean | undefined; onClose: (restore: boolean) => void; children: Slot }) {
  let panel!: HTMLDivElement, typed = "", typedAt = 0;
  const done = useContext(MenuContext);
  const items = () => Array.from(panel.querySelectorAll<HTMLButtonElement>("[data-kit-action]")).filter(item => !item.disabled && item.closest("[role=menu]") === panel);
  watch(() => ({ still: props.still, last: props.last }), ({ still, last }) => { if (!still) queueMicrotask(() => items().at(last ? -1 : 0)?.focus()); });
  const key = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing || (event.target as Element).closest("[role=menu]") !== panel) return;
    const all = items(), at = all.indexOf(document.activeElement as HTMLButtonElement), last = all.length - 1;
    const go = (next: HTMLElement | undefined) => { event.preventDefault(); event.stopPropagation(); next?.focus(); };
    if (event.key === "Tab") done();  // all of it: the focus is back on the trigger, and the browser goes on from there
    else if (event.key === "ArrowDown") go(all[(at + 1) % all.length]);
    else if (event.key === "ArrowUp") go(all[at <= 0 ? last : at - 1]);
    else if (event.key === "Home") go(all[0]);
    else if (event.key === "End") go(all[last]);
    else if (props.sub && event.key === (getComputedStyle(panel).direction === "rtl" ? "ArrowRight" : "ArrowLeft")) { go(undefined); props.onClose(true); }
    else if (event.key.length === 1 && (event.key !== " " || typed && event.timeStamp - typedAt < 600)) {
      const letter = event.key.toLocaleLowerCase();
      if (letter === " ") event.preventDefault();
      typed = event.timeStamp - typedAt > 600 ? letter : typed + letter; typedAt = event.timeStamp;
      // Pressing one letter repeatedly cycles through matches for that letter.
      const prefix = [...typed].every(char => char === letter) ? letter : typed, start = prefix.length === 1 ? at + 1 : Math.max(0, at);
      const found = [...all.slice(start), ...all.slice(0, start)].find(item => (item.dataset["label"] ?? item.textContent ?? "").trim().toLocaleLowerCase().startsWith(prefix));
      if (found) go(found);
    }
  };
  return <Panel id={props.id} role="menu" label={props.label} anchor={props.anchor} placement={props.placement} inside={props.inside} onClose={why => props.onClose(why === "escape")}
    class="kit-choice-popup kit-action-menu" attrs={{ ref: element => { panel = element; }, onKeyDown: key }}>{props.children}</Panel>;
}

export type MenuItemProps = Omit<NativeButton, "onSelect" | "type" | "role"> & {
  onSelect?: (() => void) | undefined; icon?: Slot; /** At the end of the row: a shortcut, a count. */ note?: Slot; tone?: "up" | "down" | undefined;
  /** What the letters look for, when the content is not plain text. */ label?: string | undefined;
  /** The menu stays open after it. */ keep?: boolean | undefined;
};
export function MenuItem(props: MenuItemProps & { role?: "menuitem" | "menuitemcheckbox" | "menuitemradio" | undefined }) {
  const close = useContext(MenuContext), attrs = root(props, ["onSelect", "icon", "note", "tone", "label", "keep", "children", "onClick"], "kit-choice-item");
  return <button role="menuitem" data-kit-action="" aria-label={props.label} data-label={props.label} {...attrs} type="button" tabindex="-1" data-tone={props.tone}
    onPointerMove={event => { if (event.pointerType === "mouse" && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true }); }}
    onClick={event => { invoke(props.onClick, event); if (event.defaultPrevented) return; if (!props.keep) close(); props.onSelect?.(); }}>
    {props.icon}<span>{props.children ?? props.label}</span>{slot(props, "note", note => <small>{note()}</small>)}</button>;
}
/** An item that is on or off; as `radio` it is one of a few. */
export function MenuCheck(props: Omit<MenuItemProps, "onSelect" | "icon" | "onChange"> & { checked: boolean; onChange: (checked: boolean) => void; radio?: boolean | undefined }) {
  const [own, rest] = splitProps(props, ["checked", "onChange", "radio"]);
  return <MenuItem keep {...rest} role={own.radio ? "menuitemradio" : "menuitemcheckbox"} aria-checked={flag(own.checked)} onSelect={() => own.onChange(own.radio || !own.checked)}
    icon={<CheckIcon style={{ visibility: own.checked ? "visible" : "hidden" }}/>}/>;
}
/** Items that belong together, under a name: the ones of a choice, or of one kind. */
export function MenuGroup(props: { label: Slot; children: Slot }) {
  const id = createUniqueId();
  return <div role="group" aria-labelledby={id}><div class="kit-choice-label" id={id}>{props.label}</div>{props.children}</div>;
}
export const MenuLabel = (props: { children: Slot }) => <div class="kit-choice-label" role="presentation">{props.children}</div>;
export const MenuLine = () => <hr class="kit-choice-line"/>;

/** A menu that opens beside its item: hover, Enter or the arrow towards it. */
export function SubMenu(props: { label: string; content?: Slot; icon?: Slot; disabled?: boolean | undefined; children: Slot }) {
  const id = "kit-menu-" + createUniqueId(), [open, set] = createSignal(false), [still, setStill] = createSignal(false, { equals: false });
  let host!: HTMLDivElement, item!: HTMLButtonElement, timer = 0;
  const later = (next: boolean, wait: number) => { clearTimeout(timer); timer = window.setTimeout(() => { setStill(true); set(next); }, wait); };
  const enter = () => { clearTimeout(timer); setStill(false); set(true); };
  onCleanup(() => clearTimeout(timer));
  return <div class="kit-hover" ref={host}
    onPointerOver={event => { if (event.pointerType === "mouse" && !props.disabled) { if (open()) clearTimeout(timer); else later(true, 90); } }}
    onPointerOut={event => { if (event.pointerType === "mouse" && !(event.relatedTarget instanceof Node && host.contains(event.relatedTarget))) later(false, 220); }}>
    <MenuItem ref={item} keep label={props.label} icon={props.icon} disabled={props.disabled} note={<NextIcon/>} aria-haspopup="menu" aria-expanded={flag(open())} aria-controls={open() ? id : undefined} onSelect={enter}
      onKeyDown={event => { if (event.key === (getComputedStyle(item).direction === "rtl" ? "ArrowLeft" : "ArrowRight")) { event.preventDefault(); event.stopPropagation(); enter(); } }}>{props.content ?? props.label}</MenuItem>
    <Show when={open()}><MenuPanel id={id} sub still={still()} label={props.label} anchor={() => item} placement={() => ({ side: "right", gap: 2 })} inside={node => host.contains(node)}
      onClose={restore => { set(false); if (restore) item.focus(); }}>{props.children}</MenuPanel></Show></div>;
}

export type MenuAction = {
  id: string; label: string; onSelect?: (() => void) | undefined; disabled?: boolean | undefined; content?: Slot; icon?: Slot; note?: Slot; tone?: "up" | "down" | undefined;
  /** Opens another menu. */ items?: readonly MenuAction[] | undefined; /** A line above this one. */ line?: boolean | undefined;
};
// Fresh data keeps the rows: the focus and the open menu beside one stay while a count in it changes.
const Actions = (props: { of: readonly MenuAction[] }) => <Each of={props.of} by={item => item.id}>{item => <>
  <Show when={item().line}><MenuLine/></Show>
  <Show when={item().items} fallback={<MenuItem data-kit-action={item().id} label={item().label} icon={item().icon} note={item().note} tone={item().tone} disabled={item().disabled} onSelect={() => item().onSelect?.()}>{item().content}</MenuItem>}>
    {items => <SubMenu label={item().label} content={item().content} icon={item().icon} disabled={item().disabled}><Actions of={items()}/></SubMenu>}</Show></>}</Each>;

type MenuContent = { /** Rows as data; for your own rows put MenuItem, MenuCheck, SubMenu … inside instead. */ actions?: readonly MenuAction[] | undefined; children?: Slot };
export type ActionMenuProps = Omit<Part<HTMLDivElement>, "children"> & MenuContent & {
  /** Text label of the trigger (and default accessible name of the popup). */
  label: string;
  triggerContent?: Slot;
  triggerProps?: Omit<Parameters<typeof KitButton>[0], "children" | "type" | "role" | "aria-haspopup" | "aria-expanded" | "aria-controls" | "onClick" | "onKeyDown"> & Data | undefined;
  align?: Align | undefined;
};
/** A button with a menu under it. */
export function ActionMenu(props: ActionMenuProps) {
  const id = "kit-menu-" + createUniqueId(), bar = useContext(BarContext), [open, set] = createSignal<false | "first" | "last">(false, { equals: false });
  let host!: HTMLDivElement, trigger!: HTMLButtonElement;
  const usable = () => !props.actions || props.actions.some(item => !item.disabled);
  const close = (restore = false) => { if (!open()) return; if (restore) trigger.focus({ preventScroll: true }); set(false); };
  watch(() => open() && !usable(), over => { if (over) close(); });
  const [own, button] = splitProps(bag(props, "triggerProps"), ["ref", "class", "aria-label"]);
  const attrs = root(props, ["label", "triggerContent", "triggerProps", "align", "actions", "children", "ref", "onFocusOut"], "kit-choice-root");
  return <div {...attrs} ref={element => { host = element; give(props.ref, element); }}
    onFocusOut={event => { invoke(props.onFocusOut, event); if (left(host, event)) close(); }}>
    <KitButton look={bar ? "quiet" : "soft"} {...button} class={cls("kit-menu-trigger", own.class)} role={bar ? "menuitem" : undefined} data-kit-trigger=""
      aria-label={own["aria-label"] ?? props.label} aria-haspopup="menu" aria-expanded={flag(Boolean(open()))} aria-controls={open() ? id : undefined}
      ref={element => { trigger = element; give(own.ref, element); }}
      onClick={() => { if (open()) close(); else if (usable()) set("first"); }}
      onKeyDown={event => { if ((event.key === "ArrowDown" || event.key === "ArrowUp") && usable()) { event.preventDefault(); set(event.key === "ArrowUp" ? "last" : "first"); } }}>{props.triggerContent ?? props.label}</KitButton>
    <Show when={open()}><MenuContext.Provider value={() => close(true)}>
      <MenuPanel id={id} label={props.label} last={open() === "last"} anchor={() => trigger} placement={() => ({ align: props.align ?? (bar ? "start" : "end") })} inside={node => host.contains(node)} onClose={close}>
        {props.actions && <Actions of={props.actions}/>}{props.children}</MenuPanel></MenuContext.Provider></Show>
  </div>;
}

const LONG = 550;
/** The menu of the right mouse button, a long press or the menu key, over whatever is inside. */
export function ContextMenu(props: Omit<Part<HTMLDivElement>, "children"> & { label: string; actions?: readonly MenuAction[] | undefined; menu?: Slot; children: Slot }) {
  const attrs = root(props, ["label", "actions", "menu", "children", "onContextMenu", "onPointerDown", "onPointerMove", "onPointerUp", "onPointerCancel"], "kit-context");
  const [at, open] = createSignal<{ x: number; y: number }>();
  let before: HTMLElement | null = null, timer = 0, from = { x: 0, y: 0 };
  const close = (restore = false) => { if (!at()) return; if (restore) before?.focus({ preventScroll: true }); open(undefined); };
  const show = (x: number, y: number) => { if (!at()) before = document.activeElement as HTMLElement | null; open({ x, y }); };
  // An iPhone has no such event for a long press, so a finger that rests is timed. Where the event comes, it comes first.
  const lift = () => clearTimeout(timer);
  let guard: AbortController | undefined;
  onCleanup(() => { lift(); guard?.abort(); });
  return <div {...attrs} onContextMenu={event => {
    lift();
    invoke(props.onContextMenu, event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    show(event.clientX, event.clientY);
  }} onPointerDown={event => {
    guard?.abort();
    invoke(props.onPointerDown, event);
    lift();
    if (event.pointerType !== "touch" || !event.isPrimary || event.defaultPrevented || event.target.closest("[role=menu]")) return;
    const area = event.currentTarget;
    from = { x: event.clientX, y: event.clientY };
    timer = window.setTimeout(() => {
      show(from.x, from.y);
      // Consume the compatibility click once, even on a busy main thread.
      // A new gesture, a keyboard action or disposal cancels the entire guard.
      const controller = guard = new AbortController();
      const options = { capture: true, signal: controller.signal };
      const clear = () => controller.abort();
      area.addEventListener("click", click => {
        clear();
        if (click.target instanceof Element && click.target.closest("[role=menu]")) return;
        click.preventDefault();
        click.stopPropagation();
      }, options);
      area.addEventListener("pointercancel", clear, options);
      area.ownerDocument.addEventListener("keydown", clear, options);
      area.ownerDocument.addEventListener("pointerdown", clear, options);
    }, LONG);
  }} onPointerMove={event => { invoke(props.onPointerMove, event); if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > 10) lift(); }}
    onPointerUp={event => { invoke(props.onPointerUp, event); lift(); }} onPointerCancel={event => { invoke(props.onPointerCancel, event); lift(); }}>{props.children}
    <Show when={at()} keyed>{({ x, y }) => <MenuContext.Provider value={() => close(true)}>
      <MenuPanel label={props.label} anchor={() => ({ left: x, right: x, top: y, bottom: y, width: 0, height: 0 })} placement={() => ({ gap: 2 })} onClose={close}>
        {props.actions && <Actions of={props.actions}/>}{props.menu}</MenuPanel></MenuContext.Provider>}</Show></div>;
}

/** A row of ActionMenus that works as one: arrows walk along it, and an open menu hands over to its neighbour. */
export function Menubar(props: Part<HTMLDivElement> & { label: string }) {
  const attrs = root(props, ["label", "children", "onKeyDown", "onPointerOver", "ref"], "kit-menubar");
  let bar!: HTMLDivElement;
  const triggers = () => Array.from(bar.querySelectorAll<HTMLButtonElement>("[data-kit-trigger]")).filter(item => !item.disabled);
  const only = (one: Element | undefined) => { for (const item of triggers()) item.tabIndex = item === one ? 0 : -1; };
  onMount(() => only(triggers()[0]));
  return <div role="menubar" aria-label={props.label} {...attrs} ref={element => { bar = element; give(props.ref, element); }}
    onFocusIn={event => { const one = event.target.closest("[data-kit-trigger]"); if (one) only(one); }}
    onPointerOver={event => {
      invoke(props.onPointerOver, event);
      const one = event.pointerType === "mouse" ? event.target.closest<HTMLButtonElement>("[data-kit-trigger]:not(:disabled)") : undefined, shown = triggers().find(item => item.getAttribute("aria-expanded") === "true");
      if (one && shown && one !== shown) { one.focus({ preventScroll: true }); one.click(); }  // one menu is open: the pointer opens the next
    }}
    onKeyDown={event => {
      invoke(props.onKeyDown, event);
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key], all = triggers();
      if (!step || event.defaultPrevented) return;
      event.preventDefault();
      const at = all.findIndex(item => item.parentElement!.contains(document.activeElement)), was = all[at]?.getAttribute("aria-expanded") === "true";
      const next = all[(at + step * (getComputedStyle(bar).direction === "rtl" ? -1 : 1) + all.length) % all.length];
      next?.focus();
      if (was) next?.click();
    }}><BarContext.Provider value={true}>{props.children}</BarContext.Provider></div>;
}
