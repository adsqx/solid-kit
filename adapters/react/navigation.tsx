/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useState, useEffect, type ElementType } from "react";
import { KitButton, KitLink } from "./button";
import { Sheet } from "./dialog";
import { BackIcon, NextIcon } from "./icons";
import { part, has, type As, type Part, type Slot } from "./presentation";
import "../../src/list.css";
import "../../src/navigation.css";

export function Breadcrumb({ label = "Breadcrumb", items, as, ...rest }: Omit<Part<HTMLElement>, "children"> & {
  label?: string | undefined; items: readonly { label: Slot; href?: string | undefined }[]; as?: ElementType | undefined;
}) {
  return <nav aria-label={label} {...part("kit-crumbs", rest)}><ol>{items.map((item, index) => <li key={index}>
    {item.href !== undefined && index < items.length - 1 ? <KitLink as={as} href={item.href}>{item.label}</KitLink> :
      <span aria-current={index === items.length - 1 ? "page" : undefined}>{item.label}</span>}</li>)}</ol></nav>;
}

export function Pagination({ page, pages: last, around: near = 1, label = "Pages", backLabel = "Previous page", nextLabel = "Next page", href, as, onChange, ...rest }: Omit<Part<HTMLElement>, "children" | "onChange"> & {
  page: number; pages: number; onChange?: ((page: number) => void) | undefined; href?: ((page: number) => string) | undefined;
  label?: string | undefined; backLabel?: string | undefined; nextLabel?: string | undefined; around?: number | undefined; as?: ElementType | undefined;
}) {
  const from = Math.max(2, Math.min(page - near, last - 2 * near - 2)), to = Math.min(last - 1, Math.max(page + near, 2 * near + 3));
  const list: (number | string)[] = [1];
  if (from > 2) list.push(from === 3 ? 2 : "<");
  for (let i = from; i <= to; i++) list.push(i);
  if (to < last - 1) list.push(to === last - 2 ? last - 1 : ">");
  if (last > 1) list.push(last);
  function go(next: number, content: Slot, name?: string) {
    const there = next >= 1 && next <= last;
    const same = { "aria-label": name, "aria-current": !name && next === page ? "page" as const : undefined, onClick: () => { if (there) onChange?.(next); } };
    return href && there ? <KitLink key={name ?? next} look="quiet" as={as} href={href(next)} {...same}>{content}</KitLink>
      : <KitButton key={name ?? next} look="quiet" aria-disabled={!there || undefined} {...same}>{content}</KitButton>;
  }
  return <nav aria-label={label} {...part("kit-pages", rest)}>{go(page - 1, <BackIcon/>, backLabel)}
    {list.map(item => typeof item === "number" ? go(item, item) : <span key={item} aria-hidden="true">…</span>)}
    {go(page + 1, <NextIcon/>, nextLabel)}</nav>;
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
export function useMedia(query: string) {
  const [holds, set] = useState(false);
  useEffect(() => {
    const media = window.matchMedia?.(query);
    if (!media) return;
    const look = () => set(media.matches);
    look(); media.addEventListener("change", look);
    return () => media.removeEventListener("change", look);
  }, [query]);
  return holds;
}
export function Sidebar({ label, header, footer, slim, open, onClose, closeLabel = "Close", narrow = "(max-width:760px)", children, parts, ...rest }: Part<HTMLElement> & {
  label: string; header?: Slot; footer?: Slot; slim?: boolean | undefined; open?: boolean | undefined; onClose?: (() => void) | undefined;
  closeLabel?: string | undefined; narrow?: string | undefined; parts?: { body?: Part<HTMLDivElement> | undefined } | undefined;
}) {
  const small = useMedia(narrow);
  const body = <nav aria-label={label} {...part("kit-sidebar", rest)} data-slim={!small && slim || undefined} data-sheet={small ? "" : undefined}>
    {!small && has(header) && <div className="kit-sidebar-head">{header}</div>}
    <div {...part("kit-sidebar-body", parts?.body)}>{children}</div>
    {has(footer) && <div className="kit-sidebar-foot">{footer}</div>}
  </nav>;
  return small ? <Sheet side="left" open={!!open} title={header ?? label} aria-label={label} closeLabel={closeLabel} onClose={onClose}>{body}</Sheet> : body;
}
