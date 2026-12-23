/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useState, useRef, useLayoutEffect, useId, useEffect, type MouseEvent, type AriaRole } from "react";
import { float, layer, left, type Align, type Placement, type Side } from "./layer";
import { cls, part, useCurrent, useElement, type Part, type Look, type Slot } from "./presentation";
import "../../src/card.css";
import "../../src/popover.css";

export type TriggerProps = { onClick: (event: MouseEvent) => void; "aria-expanded": boolean; "aria-controls": string | undefined; "aria-haspopup": "dialog" | "menu" };
export type PopoverProps = Look & {
  /** Leave `open` out and the panel opens itself: `trigger={t => <KitButton {...t}>Filter</KitButton>}`. */
  open?: boolean | undefined; onClose?: (() => void) | undefined; onOpenChange?: ((open: boolean) => void) | undefined;
  label: string; align?: Align | undefined; side?: Side | undefined; gap?: number | undefined;
  trigger: Slot | ((trigger: TriggerProps) => Slot); children: Slot | ((close: () => void) => Slot); panelId?: string | undefined;
  rootProps?: Part<HTMLDivElement> | undefined; panelProps?: Part<HTMLDivElement> | undefined;
};

export function Popover({ open: controlled, onClose, onOpenChange, label, align = "end", side, gap = 10, trigger, children, panelId, rootProps, panelProps, ...look }: PopoverProps) {
  const [shown, show] = useState(false), open = controlled ?? shown;
  const [root, connect] = useElement(rootProps?.ref), generated = useId(), id = panelId ?? generated;
  function set(next: boolean) {
    if (controlled === undefined) show(next);
    onOpenChange?.(next);
    if (!next) onClose?.();
  }
  const close = () => { if (open) set(false); };
  return <div {...part("kit-popover", rootProps)} ref={connect} onBlur={event => {
    rootProps?.onBlur?.(event);
    if (!event.defaultPrevented && left(event.currentTarget, event)) close();
  }}>
    {typeof trigger === "function" ? trigger({ "aria-haspopup": "dialog", "aria-expanded": open, "aria-controls": open ? id : undefined,
      onClick: event => { if (!event.defaultPrevented) set(!open); } }) : trigger}
    {open && <Panel {...look} anchor={() => root.current} placement={() => ({ side, align, gap })} inside={node => !!root.current?.contains(node)} onClose={close} enter
      back={() => root.current?.querySelector<HTMLElement>("button,a,[tabindex]")?.focus({ preventScroll: true })} attrs={panelProps} id={id} label={label}>
      {typeof children === "function" ? children(close) : children}
    </Panel>}
  </div>;
}

type PanelProps = Look & {
  anchor: Parameters<typeof float>[1]; placement: () => Placement; inside?: ((node: Node) => boolean) | undefined; onClose: (why: "escape" | "outside") => void;
  label?: string | undefined; role?: AriaRole | undefined; id?: string | undefined; attrs?: Part<HTMLDivElement> | undefined;
  children: Slot; enter?: boolean | undefined; back?: (() => void) | undefined;
};
export function Panel(props: PanelProps) {
  const { attrs, id, label, className, style, role = "dialog", children } = props;
  const [panel, connect] = useElement(attrs?.ref), latest = useCurrent(props);
  const { align, side, gap } = props.placement();
  useLayoutEffect(() => {
    const node = panel.current!;
    let pressed = false;
    const remove = layer({ inside: target => node.contains(target) || !!latest.current.inside?.(target), close: why => {
      pressed = why === "outside"; latest.current.onClose(why);
    } });
    const stop = float(node, latest.current.anchor, () => ({ align, side, gap }));
    const active = document.activeElement;
    if (latest.current.enter && !node.contains(active) && !active?.matches("input,textarea,select,[contenteditable]")) {
      (node.querySelector<HTMLElement>("[autofocus],[data-autofocus]") ?? node).focus({ preventScroll: true });
    }
    return () => {
      if (!pressed && node.contains(document.activeElement)) queueMicrotask(() => {
        if (document.activeElement === document.body) latest.current.back?.();
      });
      remove(); stop();
    };
  }, [panel, latest, align, side, gap]);
  return <div data-tone="raised" tabIndex={-1} {...attrs} ref={connect} id={id ?? attrs?.id}
    className={cls(cls("kit-popover-panel kit-card", attrs?.className), className)}
    style={style ?? attrs?.style} role={role} aria-label={label}>{children}</div>;
}

type HoverProps = Look & { children: Slot; side?: Side | undefined; align?: Align | undefined; delay?: number | undefined };
const focusable = "button,a[href],input,select,textarea,[tabindex]";
function Tip({ anchor, text, side = "top", align = "center", close, ...look }: Omit<HoverProps, "children" | "delay"> & {
  anchor: () => Element | null; close: () => void; text: Slot;
}) {
  const id = useId(), node = useRef<HTMLSpanElement>(null), latest = useCurrent({ anchor, close });
  useLayoutEffect(() => {
    const first = latest.current.anchor(), target = first?.matches(focusable) ? first : first?.querySelector(focusable) ?? first;
    const before = target?.getAttribute("aria-describedby");
    target?.setAttribute("aria-describedby", cls(id, before ?? undefined));
    const remove = layer({ inside: () => false, close: latest.current.close });
    const stop = float(node.current!, latest.current.anchor, () => ({ side, align }));
    return () => {
      if (before) target?.setAttribute("aria-describedby", before);
      else target?.removeAttribute("aria-describedby");
      remove(); stop();
    };
  }, [latest, id, side, align]);
  return <span role="tooltip" id={id} ref={node} {...part("kit-tooltip", look)}>{text}</span>;
}
let last = -Infinity;
function Hover({ children, delay = 450, side, align = "center", content, ...look }: HoverProps & { content: { text: Slot } | { card: Slot; label: string } }) {
  const host = useRef<HTMLSpanElement>(null), timer = useRef(0), [open, set] = useState(false);
  const anchor = () => host.current?.firstElementChild ?? null;
  const hold = () => window.clearTimeout(timer.current);
  useEffect(() => hold, []);
  const close = () => { hold(); set(false); };
  const later = (next: boolean, wait: number) => {
    hold();
    timer.current = window.setTimeout(() => { if (!next && open) last = performance.now(); set(next); }, wait);
  };
  const leave = (event: { relatedTarget: EventTarget | null }) => {
    if (!(event.relatedTarget instanceof Node && host.current?.contains(event.relatedTarget))) later(false, 160);
  };
  return <span className="kit-hover" ref={host} onPointerOver={event => {
    if (event.pointerType !== "touch" && !open) later(true, performance.now() - last < 300 ? 0 : delay);
    else hold();
  }} onPointerOut={leave} onPointerDown={() => { if ("text" in content) close(); }}
    onFocus={event => { if (event.target.matches(":focus-visible")) later(true, 0); }} onBlur={leave}>
    {children}
    {open && ("text" in content ? <Tip {...look} {...{ anchor, side, align, close }} text={content.text}/> :
      <Panel {...look} anchor={anchor} placement={() => ({ side, align, gap: 8 })} onClose={close} label={content.label}>{content.card}</Panel>)}
  </span>;
}
export function Tooltip({ text, ...props }: HoverProps & { text: Slot }) { return <Hover {...props} content={{ text }}/>; }
export function HoverCard({ card, label, ...props }: HoverProps & { card: Slot; label: string }) { return <Hover {...props} content={{ card, label }}/>; }
