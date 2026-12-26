/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useState, useEffect, useRef, type ElementType } from "react";
import { KitLink } from "./button";
import { Sheet } from "./dialog";
import { part, has, useElement, type As, type Part, type Slot } from "./presentation";
import "../../src/list.css";
import "../../src/navigation.css";

export { Pagination } from "./pagination";

export function Breadcrumb({ label = "Breadcrumb", items, as, ...rest }: Omit<Part<HTMLElement>, "children"> & {
  label?: string | undefined; items: readonly { label: Slot; href?: string | undefined }[]; as?: ElementType | undefined;
}) {
  return <nav aria-label={label} {...part("kit-crumbs", rest)}><ol>{items.map((item, index) => <li key={index}>
    {item.href !== undefined && index < items.length - 1 ? <KitLink as={as} href={item.href}>{item.label}</KitLink> :
      <span aria-current={index === items.length - 1 ? "page" : undefined}>{item.label}</span>}</li>)}</ol></nav>;
}

export function NavMenu({ label, ...rest }: Part<HTMLElement> & { label: string }) {
  return <nav aria-label={label} {...part("kit-nav", rest)}/>;
}
type NavOwn = { icon?: Slot; note?: Slot; active?: boolean | undefined; children?: Slot; href?: string | undefined };
export function NavItem<C extends ElementType = "a">({ as, active, icon, note, children, ...rest }: As<C, NavOwn>) {
  const Tag: ElementType = as ?? ("href" in rest ? "a" : "button");
  return <Tag type={Tag === "button" ? "button" : undefined} {...part("kit-choice-item kit-nav-item", rest)} aria-current={active ? "page" : undefined}>
    {has(icon) && <span className="kit-nav-icon" aria-hidden="true">{icon}</span>}<span>{children}</span>{has(note) && <small>{note}</small>}
  </Tag>;
}
export function NavGroup({ title, children }: { title?: Slot; children: Slot }) {
  return <div className="kit-nav-group" role="group">{has(title) && <div className="kit-choice-label">{title}</div>}{children}</div>;
}
/** True while the media query holds. A number instead: while `box` is not wider than that. */
export function useMedia(query: string | number, box?: () => Element | null | undefined) {
  const [holds, set] = useState(false);
  useEffect(() => {
    const media = typeof query === "string" ? window.matchMedia?.(query) : undefined, node = box?.(), look = () => set(media ? media.matches : node!.clientWidth <= (query as number));
    if (media) { look(); media.addEventListener("change", look); return () => media.removeEventListener("change", look); }
    if (!node || typeof query === "string") return;
    const size = new ResizeObserver(look);
    look(); size.observe(node);
    return () => size.disconnect();
  }, [query]);
  return holds;
}
export function Sidebar({ label, header, footer, slim, open, onClose, closeLabel = "Close", narrow = "(max-width:760px)", children, parts, ref, ...rest }: Part<HTMLElement> & {
  label: string; header?: Slot; footer?: Slot; slim?: boolean | undefined; open?: boolean | undefined; onClose?: (() => void) | undefined;
  closeLabel?: string | undefined; /** Media query of a narrow screen, or a number: narrow is when the place it stands in is not wider than so many pixels. */ narrow?: string | number | undefined; parts?: { body?: Part<HTMLDivElement> | undefined } | undefined;
}) {
  // In a sheet it stands somewhere else, so the place is kept from the first time.
  const [side, connect] = useElement(ref), place = useRef<Element>(undefined), small = useMedia(narrow, () => place.current ??= side.current!.parentElement!);
  const body = <nav aria-label={label} {...part("kit-sidebar", rest)} ref={connect} data-slim={!small && slim || undefined} data-sheet={small ? "" : undefined}>
    {!small && has(header) && <div className="kit-sidebar-head">{header}</div>}
    <div {...part("kit-sidebar-body", parts?.body)}>{children}</div>
    {has(footer) && <div className="kit-sidebar-foot">{footer}</div>}
  </nav>;
  return small ? <Sheet side="left" open={!!open} title={header ?? label} aria-label={label} closeLabel={closeLabel} onClose={onClose}>{body}</Sheet> : body;
}
