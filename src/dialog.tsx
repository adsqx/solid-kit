// Windows over the page, all on the native <dialog>: what is behind cannot be used, focus stays inside and returns after.
import { Show, createMemo, createUniqueId, onCleanup, onMount, splitProps, type JSX } from "#solid";
import { KitButton } from "./button";
import { CloseIcon } from "./icons";
import { layer, leave, lockScroll, type Side } from "./layer";
import { give, has, invoke, once, part, passed, root, slot, type Part, type Slot } from "./presentation";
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
/** Escape and the close button ask for it with `onClose`: the window closes when the page sets `open` to false, and stays when the
 * page does not. On a phone it rises from the bottom edge. `inline`: while the window is closed its content stays in the page. */
export function Dialog(props: DialogProps) {
  return <Show when={props.open} fallback={props.inline ? props.children : undefined}><OpenDialog {...props}/></Show>;
}

function OpenDialog(props: DialogProps) {
  let dialog!: HTMLDialogElement, heading!: HTMLHeadingElement, opener: HTMLElement | null = null, pressed = false, gone = false;
  const id = createUniqueId(), described = once(props, "description");
  onMount(() => {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    lockScroll();
    layer({ native: dialog, inside: () => true, close() {} });
    (dialog.querySelector<HTMLElement>("[autofocus]") ?? heading).focus({ preventScroll: true });
    onCleanup(() => {
      gone = true;
      leave(dialog);
      if (dialog.open) dialog.close();
      queueMicrotask(() => { if (opener?.isConnected && (document.activeElement === document.body || !document.activeElement)) opener.focus({ preventScroll: true }); });
    });
  });
  const onClose = createMemo(() => props.onClose);  // read in event handlers: a conditional handler must not start a computation there
  const close = () => onClose()?.();
  const beyond = (event: MouseEvent) => { const box = dialog.getBoundingClientRect(); return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom; };
  const attrs = root(props, ["open", "title", "closeLabel", "onClose", "inline", "children", "onCancel", "ref", "parts", "description", "footer", "outside", "side", "onClick", "onPointerDown", "onKeyDown"], "kit-dialog"), bar = part("kit-dialog-head", props, "header"), body = part("kit-dialog-body", props, "body");
  const [head, named] = splitProps(part("kit-title", props, "heading"), ["ref"]);
  return <dialog {...attrs} ref={element => { dialog = element; give(props.ref, element); }} data-side={props.side}
    aria-labelledby={attrs["aria-labelledby"] ?? id} aria-describedby={attrs["aria-describedby"] ?? (has(described()) ? id + "-about" : undefined)}
    onKeyDown={event => {
      invoke(props.onKeyDown, event);
      // The browser asks with `cancel` only once; at the second Escape it closes the window whatever the page says.
      if (event.key === "Escape" && !event.isComposing && !event.defaultPrevented) { event.preventDefault(); dialog.dispatchEvent(new Event("cancel", { cancelable: true })); }
    }}
    onClose={() => {
      // Closed by the browser: a form with method="dialog", the back button of a phone. The page still has the last word.
      if (!gone) close();
      if (!gone && !dialog.open) dialog.showModal();
    }}
    onCancel={event => {
      if (event.target !== dialog) return;  // a file field inside cancels too
      invoke(props.onCancel, event);
      if (!event.defaultPrevented) { event.preventDefault(); close(); }
    }}
    onPointerDown={event => { invoke(props.onPointerDown, event); pressed = event.target === dialog && beyond(event); }}
    onClick={event => { invoke(props.onClick, event); if (props.outside && pressed && event.target === dialog) close(); }}>
    <header {...bar}><div><h2 {...named} ref={element => { heading = element; give(head.ref, element); }} tabindex="-1" id={id}>{props.title}</h2>
      <Show when={has(described())}><p class="kit-hint" id={id + "-about"}>{described()}</p></Show></div>
      <Show when={onClose() && props.closeLabel}><KitButton look="icon" aria-label={props.closeLabel} onClick={close}><CloseIcon/></KitButton></Show></header>
    {passed(props, "children") && <div {...body}>{props.children}</div>}
    {slot(props, "footer", footer => { const foot = part("kit-dialog-foot", props, "footer"); return <footer {...foot}>{footer()}</footer>; })}
  </dialog>;
}

/** A dialog on the edge of the screen: filters, a cart, the menu on a phone. A press outside closes it; from the bottom or
 * the top it can also be pushed away by its header. */
export function Sheet(props: DialogProps) {
  const side = () => props.side ?? "right", away = () => side() === "top" ? -1 : 1;
  let from: number | undefined;
  const drag = (event: PointerEvent & { currentTarget: HTMLElement; target: Element }) => {
    invoke(props.parts?.header?.[drags[event.type as keyof typeof drags]], event);
    if (event.defaultPrevented) return;
    const sheet = event.currentTarget.closest("dialog")!;
    if (event.type === "pointerdown") {
      if (side() !== "top" && side() !== "bottom" || !props.onClose || event.target.closest("button,a,input")) return;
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

const drags = { pointerdown: "onPointerDown", pointermove: "onPointerMove", pointerup: "onPointerUp", pointercancel: "onPointerCancel" } as const;

/** Asks before something that cannot be undone. It opens on the safe answer and a press outside does nothing. */
export function AlertDialog(props: Omit<DialogProps, "footer" | "onClose" | "closeLabel" | "outside"> & {
  confirmLabel: Slot; cancelLabel: Slot; onConfirm: () => void; onClose: () => void; tone?: "up" | "down" | undefined; busy?: boolean | undefined;
}) {
  const [own, rest] = splitProps(props, ["confirmLabel", "cancelLabel", "onConfirm", "tone", "busy"]);
  return <Dialog role="alertdialog" {...rest} footer={<>
    <KitButton autofocus onClick={() => props.onClose()}>{own.cancelLabel}</KitButton>
    <KitButton look="solid" tone={own.tone} busy={own.busy} disabled={own.busy} onClick={() => own.onConfirm()}>{own.confirmLabel}</KitButton></>}/>;
}
