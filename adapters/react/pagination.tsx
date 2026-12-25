/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { type ElementType } from "react";
import { KitButton, KitLink } from "./button";
import { BackIcon, NextIcon } from "./icons";
import { part, type Part, type Slot } from "./presentation";
import "../../src/pagination.css";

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
