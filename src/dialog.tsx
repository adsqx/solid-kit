// Windows over the page, all on the native <dialog>: what is behind cannot be used, focus stays inside and returns after.
import { Show, createMemo, createUniqueId, onCleanup, onMount, splitProps, type JSX } from "solid-js";
import { KitButton } from "./button";
import { CloseIcon } from "./icons";
import { layer, lockScroll, type Side } from "./layer";
import { give, has, invoke, once, part, root, slot, type Part, type Slot } from "./presentation";
import "./card.css";
import "./dialog.css";

export type DialogProps = Omit<JSX.DialogHtmlAttributes<HTMLDialogElement>, "open" | "title" | "onClose"> & {
  parts?: { heading?: Part<HTMLHeadingElement> | undefined; header?: Part<HTMLElement> | undefined; body?: Part<HTMLDivElement> | undefined; footer?: Part<HTMLElement> | undefined } | undefined;
  open: boolean; title: Slot; closeLabel?: string | undefined; onClose?: (() => void) | undefined; inline?: boolean | undefined; children?: Slot;
  /** Said under the title and to a reader; `footer` holds the actions. */
  description?: Slot; footer?: Slot;
  /** A press on the page behind closes it. */
  outside?: boolean | undefined;
  /** Comes from this edge of the screen and takes its whole length. */
  side?: Side | undefined;
};
/** Escape and the close button call `onClose`; without it only the program can close the window. On a phone it rises from the
 * bottom edge. `inline`: while the window is closed its content stays in the page. */
export function Dialog(props: DialogProps) {
  return <Show when={props.open} fallback={props.inline ? props.children : undefined}><OpenDialog {...props}/></Show>;
}

function OpenDialog(props: DialogProps) {
  let dialog!: HTMLDialogElement, heading!: HTMLHeadingElement, opener: HTMLElement | null = null, pressed = false;
  const id = createUniqueId(), described = once(props, "description");
  onMount(() => {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    lockScroll();
    layer({ native: true, inside: () => true, close() {} });
    (dialog.querySelector<HTMLElement>("[autofocus]") ?? heading).focus({ preventScroll: true });
    onCleanup(() => {
      if (dialog.open) dialog.close();
      queueMicrotask(() => { if (opener?.isConnected && (document.activeElement === document.body || !document.activeElement)) opener.focus({ preventScroll: true }); });
    });
  });
  const onClose = createMemo(() => props.onClose);  // read in event handlers: a conditional handler must not start a computation there
  const close = () => {
    const leave = onClose();
    if (!leave) return;
    dialog.close();
    leave();
    queueMicrotask(() => { if (opener?.isConnected) opener.focus({ preventScroll: true }); });
  };
  const [own, rest] = splitProps(props, ["open", "title", "closeLabel", "onClose", "inline", "children", "onCancel", "ref", "parts", "description", "footer", "outside", "side", "onClick", "onPointerDown"]);
  const attrs = root("kit-dialog", rest), bar = part("kit-dialog-head", own, "header"), body = part("kit-dialog-body", own, "body");
  const [head, named] = splitProps(part("kit-title", own, "heading"), ["ref"]);
  return <dialog {...attrs} ref={element => { dialog = element; give(own.ref, element); }} data-side={own.side}
    aria-labelledby={attrs["aria-labelledby"] ?? id} aria-describedby={attrs["aria-describedby"] ?? (has(described()) ? id + "-about" : undefined)}
    onCancel={event => {
      if (event.target !== dialog) return;  // a file field inside cancels too
      invoke(own.onCancel, event);
      if (!event.defaultPrevented) { event.preventDefault(); close(); }
    }}
    onPointerDown={event => { invoke(own.onPointerDown, event); pressed = event.target === dialog; }}
    onClick={event => { invoke(own.onClick, event); if (own.outside && pressed && event.target === dialog) close(); }}>
    <header {...bar}><div><h2 {...named} ref={element => { heading = element; give(head.ref, element); }} tabindex="-1" id={id}>{own.title}</h2>
      <Show when={has(described())}><p class="kit-hint" id={id + "-about"}>{described()}</p></Show></div>
      <Show when={onClose() && own.closeLabel}><KitButton look="icon" aria-label={own.closeLabel} onClick={close}><CloseIcon/></KitButton></Show></header>
    {"children" in own && <div {...body}>{own.children}</div>}
    {slot(own, "footer", footer => { const foot = part("kit-dialog-foot", own, "footer"); return <footer {...foot}>{footer()}</footer>; })}
  </dialog>;
}

/** A dialog on the edge of the screen: filters, a cart, the menu on a phone. A press outside closes it; from the bottom or
 * the top it can also be pushed away by its header. */
export function Sheet(props: DialogProps) {
  const side = () => props.side ?? "right", away = () => side() === "top" ? -1 : 1;
  let from: number | undefined;
  const drag = (event: PointerEvent & { currentTarget: HTMLElement }) => {
    const sheet = event.currentTarget.closest("dialog")!;
    if (event.type === "pointerdown") {
      if (side() !== "top" && side() !== "bottom" || !props.onClose || (event.target as Element).closest("button,a,input")) return;
      from = event.clientY;
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (from === undefined) return;
    const moved = Math.max(0, (event.clientY - from) * away());
    if (event.type === "pointermove") { sheet.style.translate = `0 ${moved * away()}px`; return; }
    from = undefined;
    sheet.style.translate = "";
    if (event.type === "pointerup" && moved > 80) props.onClose?.();
  };
  const header = (): Part<HTMLElement> => ({ ...props.parts?.header, onPointerDown: drag, onPointerMove: drag, onPointerUp: drag, onPointerCancel: drag });
  return <Dialog outside {...props} side={side()} parts={{ ...props.parts, header: header() }}/>;
}

/** Asks before something that cannot be undone. It opens on the safe answer and a press outside does nothing. */
export function AlertDialog(props: Omit<DialogProps, "footer" | "onClose" | "closeLabel" | "outside"> & {
  confirmLabel: Slot; cancelLabel: Slot; onConfirm: () => void; onClose: () => void; tone?: "up" | "down" | undefined; busy?: boolean | undefined;
}) {
  const [own, rest] = splitProps(props, ["confirmLabel", "cancelLabel", "onConfirm", "tone", "busy"]);
  return <Dialog role="alertdialog" {...rest} footer={<>
    <KitButton autofocus onClick={() => props.onClose()}>{own.cancelLabel}</KitButton>
    <KitButton look="solid" tone={own.tone} busy={own.busy} disabled={own.busy} onClick={() => own.onConfirm()}>{own.confirmLabel}</KitButton></>}/>;
}
