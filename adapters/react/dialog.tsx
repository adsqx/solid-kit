/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useId, useLayoutEffect, useRef, type PointerEvent } from "react";
import { KitButton } from "./button";
import { CloseIcon } from "./icons";
import { layer, lockScroll, type Side } from "./layer";
import { has, part, useElement, type Native, type Part, type Slot } from "./presentation";
import "../../src/card.css";
import "../../src/dialog.css";

export type DialogProps = Omit<Native<"dialog">, "open" | "title" | "onClose"> & {
  parts?: { heading?: Part<HTMLHeadingElement> | undefined; header?: Part<HTMLElement> | undefined; body?: Part<HTMLDivElement> | undefined; footer?: Part<HTMLElement> | undefined } | undefined;
  open: boolean; title: Slot; closeLabel?: string | undefined; onClose?: (() => void) | undefined; inline?: boolean | undefined; children?: Slot;
  /** Said under the title and to a reader; `footer` holds the actions. */
  description?: Slot; footer?: Slot;
  /** A press on the page behind closes it. */
  outside?: boolean | undefined;
  /** Comes from this edge of the screen and takes its whole length. */
  side?: Side | undefined;
};

export function Dialog(props: DialogProps) {
  return props.open ? <OpenDialog {...props}/> : props.inline ? props.children : null;
}
function OpenDialog({ title, open: _open, inline: _inline, description, side, outside, children, footer, parts, ref, closeLabel, onClose, onCancel, onPointerDown, onClick, onKeyDown, ...rest }: DialogProps) {
  const generated = useId(), id = parts?.heading?.id ?? generated, pressed = useRef(false);
  const [dialog, connect] = useElement(ref);
  useLayoutEffect(() => {
    const node = dialog.current!, before = document.activeElement;
    if (node.showModal) node.showModal();
    else node.open = true;
    const unlock = lockScroll(), remove = layer({ native: node, inside: () => true, close() {} });
    (node.querySelector<HTMLElement>("[autofocus],[data-autofocus]") ?? node.querySelector("h2"))?.focus({ preventScroll: true });
    return () => {
      remove(); unlock();
      if (node.open) node.close?.();
      if (before instanceof HTMLElement) queueMicrotask(() => {
        if (before.isConnected && document.activeElement === document.body) before.focus({ preventScroll: true });
      });
    };
  }, [dialog]);
  return <dialog {...part("kit-dialog", rest)} ref={connect} data-side={side}
    aria-labelledby={rest["aria-labelledby"] ?? id} aria-describedby={rest["aria-describedby"] ?? (has(description) ? id + "-about" : undefined)}
    onKeyDown={event => {
      onKeyDown?.(event);
      if (event.key === "Escape" && !event.nativeEvent.isComposing && !event.defaultPrevented) {
        event.preventDefault();
        event.currentTarget.dispatchEvent(new Event("cancel", { cancelable: true }));
      }
    }}
    onClose={event => {
      const node = event.currentTarget;
      if (event.target !== node || !node.isConnected || node.open) return;
      onClose?.();
      if (node.isConnected && !node.open) node.showModal?.();
    }}
    onCancel={event => {
      if (event.target !== event.currentTarget) return;
      onCancel?.(event);
      if (!event.defaultPrevented) { event.preventDefault(); onClose?.(); }
    }}
    onPointerDown={event => {
      onPointerDown?.(event);
      const box = event.currentTarget.getBoundingClientRect();
      pressed.current = !event.defaultPrevented && event.target === event.currentTarget &&
        (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
    }}
    onClick={event => {
      onClick?.(event);
      if (!event.defaultPrevented && outside && pressed.current && event.target === event.currentTarget) onClose?.();
      pressed.current = false;
    }}>
    <header {...part("kit-dialog-head", parts?.header)}><div>
      <h2 {...part("kit-title", parts?.heading)} tabIndex={-1} id={id}>{title}</h2>
      {has(description) && <p className="kit-hint" id={id + "-about"}>{description}</p>}</div>
      {onClose && closeLabel && <KitButton look="icon" aria-label={closeLabel} onClick={() => onClose()}><CloseIcon/></KitButton>}
    </header>
    {children !== undefined && <div {...part("kit-dialog-body", parts?.body)}>{children}</div>}
    {has(footer) && <footer {...part("kit-dialog-foot", parts?.footer)}>{footer}</footer>}
  </dialog>;
}

const drags = { pointerdown: "onPointerDown", pointermove: "onPointerMove", pointerup: "onPointerUp", pointercancel: "onPointerCancel" } as const;
export function Sheet({ side = "right", parts, ...props }: DialogProps) {
  const from = useRef<number | undefined>(undefined), away = side === "top" ? -1 : 1;
  function drag(event: PointerEvent<HTMLElement>) {
    parts?.header?.[drags[event.type as keyof typeof drags]]?.(event);
    if (event.defaultPrevented) return;
    if (event.type === "pointerdown") {
      if (side !== "top" && side !== "bottom" || !props.onClose || (event.target as Element).closest("button,a,input")) return;
      from.current = event.clientY;
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (from.current === undefined) return;
    const sheet = event.currentTarget.closest("dialog")!, moved = Math.max(0, (event.clientY - from.current) * away);
    if (event.type === "pointermove") { sheet.style.translate = `0 ${moved * away}px`; return; }
    from.current = undefined;
    sheet.style.translate = "";
    if (event.type === "pointerup" && moved > 80) props.onClose?.();
  }
  const header = { ...parts?.header, onPointerDown: drag, onPointerMove: drag, onPointerUp: drag, onPointerCancel: drag };
  return <Dialog outside {...props} side={side} parts={{ ...parts, header }}/>;
}
export function AlertDialog({ confirmLabel, cancelLabel, onConfirm, tone, busy, ...rest }: Omit<DialogProps, "footer" | "onClose" | "closeLabel" | "outside"> & {
  confirmLabel: Slot; cancelLabel: Slot; onConfirm: () => void; onClose: () => void; tone?: "up" | "down" | undefined; busy?: boolean | undefined;
}) {
  return <Dialog role="alertdialog" {...rest} footer={<>
    <KitButton data-autofocus="" onClick={() => rest.onClose()}>{cancelLabel}</KitButton>
    <KitButton look="solid" tone={tone} busy={busy} disabled={busy} onClick={() => onConfirm()}>{confirmLabel}</KitButton>
  </>}/>;
}
