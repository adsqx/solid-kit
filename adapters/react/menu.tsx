/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { Fragment, createContext, useContext, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { KitButton } from "./button";
import { CheckIcon, NextIcon } from "./icons";
import { left, type Align, type Placement } from "./layer";
import { Panel } from "./popover";
import { cls, part, has, useElement, type Data, type Part, type Native, type Slot } from "./presentation";
import "../../src/list.css";

type NativeButton = Native<"button">;
const MenuContext = /* @__PURE__ */ createContext<() => void>(() => {});
const BarContext = /* @__PURE__ */ createContext(false);
function MenuPanel(props: { id?: string | undefined; label: string; anchor: Parameters<typeof Panel>[0]["anchor"]; placement: () => Placement; inside?: ((node: Node) => boolean) | undefined; last?: boolean | undefined; still?: boolean | undefined; sub?: boolean | undefined; onClose: (restore: boolean) => void; children: Slot }) {
  const root = useRef<HTMLDivElement>(null), buffer = useRef({ text: "", at: -Infinity });
  const done = useContext(MenuContext);
  const items = () => Array.from(root.current!.querySelectorAll<HTMLButtonElement>("[data-kit-action]"))
    .filter(item => !item.disabled && item.closest("[role=menu]") === root.current);
  useLayoutEffect(() => {
    if (!props.still) (items().at(props.last ? -1 : 0) ?? root.current)?.focus();
  }, [props.still, props.last]);
  function key(event: KeyboardEvent) {
    const panel = root.current!;
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing || (event.target as Element).closest("[role=menu]") !== panel) return;
    let { text: typed, at: typedAt } = buffer.current;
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
      buffer.current = { text: typed, at: typedAt };
      // Pressing one letter repeatedly cycles through matches for that letter.
      const prefix = [...typed].every(char => char === letter) ? letter : typed, start = prefix.length === 1 ? at + 1 : Math.max(0, at);
      const found = [...all.slice(start), ...all.slice(0, start)].find(item => (item.dataset["label"] ?? item.textContent ?? "").trim().toLocaleLowerCase().startsWith(prefix));
      if (found) go(found);
    }
  }
  return <Panel id={props.id} role="menu" label={props.label} anchor={props.anchor} placement={props.placement} inside={props.inside} onClose={why => props.onClose(why === "escape")}
    className="kit-choice-popup kit-action-menu" attrs={{ ref: root, onKeyDown: key }}>{props.children}</Panel>;
}
export type MenuItemProps = Omit<NativeButton, "onSelect" | "type" | "role"> & {
  onSelect?: (() => void) | undefined; icon?: Slot; /** At the end of the row: a shortcut, a count. */ note?: Slot; tone?: "up" | "down" | undefined;
  /** What the letters look for, when the content is not plain text. */ label?: string | undefined;
  /** The menu stays open after it. */ keep?: boolean | undefined;
};
export function MenuItem({ onSelect, icon, note, tone, label, keep, children, onClick, onPointerMove, ...rest }: MenuItemProps & {
  role?: "menuitem" | "menuitemcheckbox" | "menuitemradio" | undefined;
}) {
  const close = useContext(MenuContext);
  return <button role="menuitem" data-kit-action="" aria-label={label} data-label={label} {...part("kit-choice-item", rest)} type="button" tabIndex={-1} data-tone={tone}
    onPointerMove={event => {
      onPointerMove?.(event);
      if (!event.defaultPrevented && event.pointerType === "mouse" && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
    }}
    onClick={event => { onClick?.(event); if (event.defaultPrevented) return; if (!keep) close(); onSelect?.(); }}>
    {icon}<span>{children ?? label}</span>{has(note) && <small>{note}</small>}
  </button>;
}
export function MenuCheck({ checked, onChange, radio, ...rest }: Omit<MenuItemProps, "onSelect" | "icon" | "onChange"> & {
  checked: boolean; onChange: (checked: boolean) => void; radio?: boolean | undefined;
}) {
  return <MenuItem keep {...rest} role={radio ? "menuitemradio" : "menuitemcheckbox"} aria-checked={checked} onSelect={() => onChange(radio || !checked)}
    icon={<CheckIcon style={{ visibility: checked ? "visible" : "hidden" }}/>}/>;
}
export function MenuGroup({ label, children }: { label: Slot; children: Slot }) {
  const id = useId();
  return <div role="group" aria-labelledby={id}><div className="kit-choice-label" id={id}>{label}</div>{children}</div>;
}
export const MenuLabel = ({ children }: { children: Slot }) => <div className="kit-choice-label" role="presentation">{children}</div>;
export const MenuLine = () => <hr className="kit-choice-line"/>;

export function SubMenu({ label, content, icon, disabled, children }: { label: string; content?: Slot; icon?: Slot; disabled?: boolean | undefined; children: Slot }) {
  const id = useId(), [mode, set] = useState<"click" | "hover" | null>(null);
  const host = useRef<HTMLDivElement>(null), item = useRef<HTMLButtonElement>(null), timer = useRef(0);
  const clear = () => window.clearTimeout(timer.current);
  const later = (next: "hover" | null, wait: number) => { clear(); timer.current = window.setTimeout(() => set(next), wait); };
  const enter = () => { clear(); set("click"); };
  useLayoutEffect(() => clear, []);
  return <div className="kit-hover" ref={host}
    onPointerOver={event => { if (event.pointerType === "mouse" && !disabled) { if (mode) clear(); else later("hover", 90); } }}
    onPointerOut={event => { if (event.pointerType === "mouse" && !(event.relatedTarget instanceof Node && host.current?.contains(event.relatedTarget))) later(null, 220); }}>
    <MenuItem ref={item} keep label={label} icon={icon} disabled={disabled} note={<NextIcon/>} aria-haspopup="menu" aria-expanded={!!mode} aria-controls={mode ? id : undefined} onSelect={enter}
      onKeyDown={event => { if (event.key === (getComputedStyle(event.currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight")) {
        event.preventDefault(); event.stopPropagation(); enter();
      } }}>{content ?? label}</MenuItem>
    {mode && <MenuPanel id={id} sub still={mode === "hover"} label={label} anchor={() => item.current} placement={() => ({ side: "right", gap: 2 })}
      inside={node => !!host.current?.contains(node)} onClose={restore => { clear(); set(null); if (restore) item.current?.focus(); }}>{children}</MenuPanel>}
  </div>;
}
export type MenuAction = {
  id: string; label: string; onSelect?: (() => void) | undefined; disabled?: boolean | undefined; content?: Slot; icon?: Slot; note?: Slot; tone?: "up" | "down" | undefined;
  /** Opens another menu. */ items?: readonly MenuAction[] | undefined; /** A line above this one. */ line?: boolean | undefined;
};
function Actions({ of }: { of: readonly MenuAction[] }) {
  return <>{of.map(({ id, line, items, content, ...item }) => <Fragment key={id}>{line && <MenuLine/>}
    {items ? <SubMenu {...item} content={content}><Actions of={items}/></SubMenu> :
      <MenuItem data-kit-action={id} {...item}>{content}</MenuItem>}</Fragment>)}</>;
}
type MenuContent = { /** Rows as data; for your own rows put MenuItem, MenuCheck, SubMenu … inside instead. */ actions?: readonly MenuAction[] | undefined; children?: Slot };
export type ActionMenuProps = Omit<Part<HTMLDivElement>, "children"> & MenuContent & {
  /** Text label of the trigger (and default accessible name of the popup). */
  label: string;
  triggerContent?: Slot;
  triggerProps?: Omit<Parameters<typeof KitButton>[0], "children" | "type" | "role" | "aria-haspopup" | "aria-expanded" | "aria-controls" | "onClick" | "onKeyDown"> & Data | undefined;
  align?: Align | undefined;
};
export function ActionMenu({ label, triggerContent, triggerProps, align, actions, children, ref, onBlur, ...rest }: ActionMenuProps) {
  const id = useId(), bar = useContext(BarContext), [open, set] = useState<false | "first" | "last">(false);
  const [host, connect] = useElement(ref), [trigger, attach] = useElement(triggerProps?.ref);
  const usable = !actions || actions.some(item => !item.disabled);
  function close(restore = false) {
    if (restore) trigger.current?.focus({ preventScroll: true });
    set(false);
  }
  useLayoutEffect(() => { if (!usable) set(false); }, [usable]);
  return <div {...part("kit-choice-root", rest)} ref={connect}
    onBlur={event => { onBlur?.(event); if (!event.defaultPrevented && left(event.currentTarget, event)) close(); }}>
    <KitButton look={bar ? "quiet" : "soft"} {...triggerProps} className={cls("kit-menu-trigger", triggerProps?.className)} role={bar ? "menuitem" : undefined} data-kit-trigger=""
      aria-label={triggerProps?.["aria-label"] ?? label} aria-haspopup="menu" aria-expanded={!!open} aria-controls={open ? id : undefined} ref={attach}
      onClick={() => { if (open) close(); else if (usable) set("first"); }}
      onKeyDown={event => { if ((event.key === "ArrowDown" || event.key === "ArrowUp") && usable) {
        event.preventDefault(); set(event.key === "ArrowUp" ? "last" : "first");
      } }}>{triggerContent ?? label}</KitButton>
    {open && <MenuContext value={() => close(true)}>
      <MenuPanel id={id} label={label} last={open === "last"} anchor={() => trigger.current} placement={() => ({ align: align ?? (bar ? "start" : "end") })}
        inside={node => !!host.current?.contains(node)} onClose={close}>
        {actions && <Actions of={actions}/>}{children}</MenuPanel></MenuContext>}
  </div>;
}
export function ContextMenu({ label, actions, menu, children, onContextMenu, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, ...rest }: Omit<Part<HTMLDivElement>, "children"> & {
  label: string; actions?: readonly MenuAction[] | undefined; menu?: Slot; children: Slot;
}) {
  const [at, open] = useState<{ x: number; y: number }>(), before = useRef<HTMLElement | null>(null);
  const timer = useRef(0), from = useRef({ x: 0, y: 0 });
  const close = (restore = false) => { if (restore) before.current?.focus({ preventScroll: true }); open(undefined); };
  const show = (x: number, y: number) => { if (!at) before.current = document.activeElement as HTMLElement | null; open({ x, y }); };
  const lift = () => window.clearTimeout(timer.current);
  useLayoutEffect(() => lift, []);
  return <div {...part("kit-context", rest)} onContextMenu={event => {
    lift(); onContextMenu?.(event);
    if (!event.defaultPrevented) { event.preventDefault(); show(event.clientX, event.clientY); }
  }} onPointerDown={event => {
    onPointerDown?.(event); lift();
    if (event.pointerType !== "touch" || !event.isPrimary || event.defaultPrevented || (event.target as Element).closest("[role=menu]")) return;
    const area = event.currentTarget;
    from.current = { x: event.clientX, y: event.clientY };
    timer.current = window.setTimeout(() => {
      show(from.current.x, from.current.y);
      const swallow = (click: Event) => { click.preventDefault(); click.stopPropagation(); };
      area.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(() => area.removeEventListener("click", swallow, true), 900);
    }, 550);
  }} onPointerMove={event => { onPointerMove?.(event); if (Math.hypot(event.clientX - from.current.x, event.clientY - from.current.y) > 10) lift(); }}
    onPointerUp={event => { onPointerUp?.(event); lift(); }} onPointerCancel={event => { onPointerCancel?.(event); lift(); }}>{children}
    {at && <MenuContext value={() => close(true)}>
      <MenuPanel key={at.x + "," + at.y} label={label} anchor={() => ({ left: at.x, right: at.x, top: at.y, bottom: at.y, width: 0, height: 0 })} placement={() => ({ gap: 2 })} onClose={close}>
        {actions && <Actions of={actions}/>}{menu}</MenuPanel></MenuContext>}
  </div>;
}
export function Menubar({ label, ref, children, onFocus, onPointerOver, onKeyDown, ...rest }: Part<HTMLDivElement> & { label: string }) {
  const [bar, connect] = useElement(ref);
  const triggers = () => Array.from(bar.current!.querySelectorAll<HTMLButtonElement>("[data-kit-trigger]")).filter(item => !item.disabled);
  const only = (one: Element | undefined) => { for (const item of triggers()) item.tabIndex = item === one ? 0 : -1; };
  useLayoutEffect(() => {
    const all = triggers();
    only(all.find(item => item.tabIndex === 0) ?? all[0]);
  }, [children]);
  return <div role="menubar" aria-label={label} {...part("kit-menubar", rest)} ref={connect}
    onFocus={event => { onFocus?.(event); const one = event.target.closest("[data-kit-trigger]"); if (one) only(one); }}
    onPointerOver={event => {
      onPointerOver?.(event);
      const one = event.pointerType === "mouse" ? (event.target as Element).closest<HTMLButtonElement>("[data-kit-trigger]:not(:disabled)") : undefined;
      const shown = triggers().find(item => item.getAttribute("aria-expanded") === "true");
      if (one && shown && one !== shown) { one.focus({ preventScroll: true }); one.click(); }
    }}
    onKeyDown={event => {
      onKeyDown?.(event);
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key], all = triggers();
      if (!step || event.defaultPrevented) return;
      event.preventDefault();
      const at = all.findIndex(item => item.parentElement!.contains(document.activeElement)), was = all[at]?.getAttribute("aria-expanded") === "true";
      const next = all[(at + step * (getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1) + all.length) % all.length];
      next?.focus();
      if (was) next?.click();
    }}><BarContext value={true}>{children}</BarContext></div>;
}
