// Ways through an app. Rows of a sidebar and of a menu are the same element with the same look.
import { For, Show, createMemo, createSignal, onCleanup, onMount, splitProps, type ValidComponent } from "solid-js";
import { Dynamic } from "solid-js/web";
import { KitButton, KitLink } from "./button";
import { Sheet } from "./dialog";
import { BackIcon, NextIcon } from "./icons";
import { part, root, slot, type As, type Part, type Slot } from "./presentation";
import "./list.css";
import "./navigation.css";

/** The way back up. The last one is the page itself. `as` takes a router's link. */
export function Breadcrumb(props: Omit<Part<HTMLElement>, "children"> & { label?: string | undefined; items: readonly { label: Slot; href?: string | undefined }[]; as?: ValidComponent | undefined }) {
  const [own, rest] = splitProps(props, ["label", "items", "as"]), attrs = root("kit-crumbs", rest);
  return <nav aria-label={own.label ?? "Breadcrumb"} {...attrs}><ol><For each={own.items}>{(item, index) => <li>
    <Show when={item.href !== undefined && index() < own.items.length - 1} fallback={<span aria-current={index() === own.items.length - 1 ? "page" : undefined}>{item.label}</span>}><KitLink as={own.as as "a"} href={item.href}>{item.label}</KitLink></Show></li>}</For></ol></nav>;
}

/** 1 … 4 5 6 … 20. With `href` the pages are links. */
export function Pagination(props: Omit<Part<HTMLElement>, "children" | "onChange"> & { page: number; pages: number; onChange?: ((page: number) => void) | undefined; href?: ((page: number) => string) | undefined; label?: string | undefined; backLabel?: string | undefined; nextLabel?: string | undefined; around?: number | undefined; as?: ValidComponent | undefined }) {
  const [own, rest] = splitProps(props, ["page", "pages", "onChange", "href", "label", "backLabel", "nextLabel", "around", "as"]), attrs = root("kit-pages", rest);
  const shown = createMemo(() => {
    const last = own.pages, near = own.around ?? 1, from = Math.max(2, Math.min(own.page - near, last - 2 * near - 2)), to = Math.min(last - 1, Math.max(own.page + near, 2 * near + 3)), list: (number | string)[] = [1];
    if (from > 2) list.push(from === 3 ? 2 : "<");
    for (let page = from; page <= to; page++) list.push(page);
    if (to < last - 1) list.push(to === last - 2 ? last - 1 : ">");
    if (last > 1) list.push(last);
    return list;
  });
  const go = (page: () => number, content: () => Slot, label?: () => string) => {
    const there = () => page() >= 1 && page() <= own.pages;
    const same = { get "aria-label"() { return label?.(); }, get "aria-current"() { return !label && own.page === page() ? "page" as const : undefined; }, onClick: () => { if (there()) own.onChange?.(page()); } };
    // At the end an arrow is only said to be off: a button that is really off would drop the focus.
    return <Show when={own.href && there()} fallback={<KitButton look="quiet" aria-disabled={!there() || undefined} {...same}>{content()}</KitButton>}><KitLink look="quiet" as={own.as as "a"} href={own.href!(page())} {...same}>{content()}</KitLink></Show>;
  };
  return <nav aria-label={own.label ?? "Pages"} {...attrs}>
    {go(() => own.page - 1, () => <BackIcon/>, () => own.backLabel ?? "Previous page")}
    <For each={shown()}>{page => typeof page === "number" ? go(() => page, () => page) : <span aria-hidden="true">…</span>}</For>
    {go(() => own.page + 1, () => <NextIcon/>, () => own.nextLabel ?? "Next page")}</nav>;
}

/** Top navigation: links next to each other, and Popover for the ones that open a card. */
export function NavMenu(props: Part<HTMLElement> & { label: string }) {
  const [own, rest] = splitProps(props, ["label"]), attrs = root("kit-nav", rest);
  return <nav aria-label={own.label} {...attrs}/>;
}

type NavOwn = { icon?: Slot; note?: Slot; active?: boolean | undefined; children?: Slot; href?: string | undefined; onClick?: ((event: MouseEvent) => void) | undefined };
/** One place to go: a link with `href`, a button without it. */
export function NavItem<C extends ValidComponent = "a">(props: As<C, NavOwn>) {
  const [own, rest] = splitProps(props as As<"a", NavOwn>, ["icon", "note", "active", "as", "children"]), attrs = root("kit-choice-item kit-nav-item", rest);
  return <Dynamic component={own.as ?? ("href" in props ? "a" : "button")} type={"href" in props || own.as ? undefined : "button"} {...attrs} aria-current={own.active ? "page" : undefined}>
    {slot(own, "icon", icon => <span class="kit-nav-icon" aria-hidden="true">{icon()}</span>)}<span>{own.children}</span>{slot(own, "note", note => <small>{note()}</small>)}</Dynamic>;
}
export const NavGroup = (props: { title?: Slot; children: Slot }) => <div class="kit-nav-group" role="group">{slot(props, "title", title => <div class="kit-choice-label">{title()}</div>)}{props.children}</div>;

/** True while the media query holds. */
export function createMedia(query: string) {
  const [holds, set] = createSignal(false);
  onMount(() => { const media = matchMedia(query), look = () => set(media.matches); look(); media.addEventListener("change", look); onCleanup(() => media.removeEventListener("change", look)); });
  return holds;
}
/** The side of an app. `slim` leaves only the icons. On a narrow screen it is a Sheet that `open` shows. */
export function Sidebar(props: Part<HTMLElement> & { label: string; header?: Slot; footer?: Slot; slim?: boolean | undefined; open?: boolean | undefined; onClose?: (() => void) | undefined; closeLabel?: string | undefined; /** Media query of a narrow screen. */ narrow?: string | undefined; parts?: { body?: Part<HTMLDivElement> | undefined } | undefined }) {
  const small = createMedia(props.narrow ?? "(max-width:760px)"), [own, rest] = splitProps(props, ["label", "header", "footer", "slim", "open", "onClose", "closeLabel", "narrow", "children", "parts"]);
  const attrs = root("kit-sidebar", rest), body = part("kit-sidebar-body", own, "body");
  const inside = () => <><div {...body}>{own.children}</div>{slot(own, "footer", footer => <div class="kit-sidebar-foot">{footer()}</div>)}</>;
  return <Show when={small()} fallback={<nav aria-label={own.label} {...attrs} data-slim={own.slim || undefined}>{slot(own, "header", header => <div class="kit-sidebar-head">{header()}</div>)}{inside()}</nav>}>
    <Sheet side="left" open={Boolean(own.open)} title={own.header ?? own.label} aria-label={own.label} closeLabel={own.closeLabel ?? "Close"} onClose={() => own.onClose?.()}><nav aria-label={own.label} {...attrs} data-sheet="">{inside()}</nav></Sheet></Show>;
}
