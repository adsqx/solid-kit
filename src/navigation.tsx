// Ways through an app. Rows of a sidebar and of a menu are the same element with the same look.
import { For, Show, createMemo, createSignal, onCleanup, onMount, type ValidComponent } from "solid-js";
import { Dynamic } from "solid-js/web";
import { KitButton, KitLink } from "./button";
import { Sheet } from "./dialog";
import { BackIcon, NextIcon } from "./icons";
import { dress, fixed, root, slot, type As, type Part, type Slot } from "./presentation";
import "./list.css";
import "./navigation.css";

/** The way back up. The last one is the page itself. `as` takes a router's link. */
export function Breadcrumb(props: Omit<Part<HTMLElement>, "children"> & { label?: string | undefined; items: readonly { label: Slot; href?: string | undefined }[]; as?: ValidComponent | undefined }) {
  const attrs = root(props, ["label", "items", "as"], "kit-crumbs");
  return <nav aria-label={props.label ?? "Breadcrumb"} {...attrs}><ol><For each={props.items}>{(item, index) => <li>
    <Show when={item.href !== undefined && index() < props.items.length - 1} fallback={<span aria-current={index() === props.items.length - 1 ? "page" : undefined}>{item.label}</span>}><KitLink as={props.as as "a"} href={item.href}>{item.label}</KitLink></Show></li>}</For></ol></nav>;
}

/** 1 … 4 5 6 … 20. With `href` the pages are links. */
export function Pagination(props: Omit<Part<HTMLElement>, "children" | "onChange"> & { page: number; pages: number; onChange?: ((page: number) => void) | undefined; href?: ((page: number) => string) | undefined; label?: string | undefined; backLabel?: string | undefined; nextLabel?: string | undefined; around?: number | undefined; as?: ValidComponent | undefined }) {
  const attrs = root(props, ["page", "pages", "onChange", "href", "label", "backLabel", "nextLabel", "around", "as"], "kit-pages");
  const shown = createMemo(() => {
    const last = props.pages, near = props.around ?? 1, from = Math.max(2, Math.min(props.page - near, last - 2 * near - 2)), to = Math.min(last - 1, Math.max(props.page + near, 2 * near + 3)), list: (number | string)[] = [1];
    if (from > 2) list.push(from === 3 ? 2 : "<");
    for (let page = from; page <= to; page++) list.push(page);
    if (to < last - 1) list.push(to === last - 2 ? last - 1 : ">");
    if (last > 1) list.push(last);
    return list;
  });
  const go = (page: () => number, content: () => Slot, label?: () => string) => {
    const there = () => page() >= 1 && page() <= props.pages;
    const same = { get "aria-label"() { return label?.(); }, get "aria-current"() { return !label && props.page === page() ? "page" as const : undefined; }, onClick: () => { if (there()) props.onChange?.(page()); } };
    // At the end an arrow is only said to be off: a button that is really off would drop the focus.
    return <Show when={props.href && there()} fallback={<KitButton look="quiet" aria-disabled={!there() || undefined} {...same}>{content()}</KitButton>}><KitLink look="quiet" as={props.as as "a"} href={props.href!(page())} {...same}>{content()}</KitLink></Show>;
  };
  return <nav aria-label={props.label ?? "Pages"} {...attrs}>
    {go(() => props.page - 1, () => <BackIcon/>, () => props.backLabel ?? "Previous page")}
    <For each={shown()}>{page => typeof page === "number" ? go(() => page, () => page) : <span aria-hidden="true">…</span>}</For>
    {go(() => props.page + 1, () => <NextIcon/>, () => props.nextLabel ?? "Next page")}</nav>;
}

/** Top navigation: links next to each other, and Popover for the ones that open a card. */
export function NavMenu(props: Part<HTMLElement> & { label: string }) {
  const attrs = root(props, ["label"], "kit-nav");
  return <nav aria-label={props.label} {...attrs}/>;
}

type NavOwn = { icon?: Slot; note?: Slot; active?: boolean | undefined; children?: Slot; href?: string | undefined; onClick?: ((event: MouseEvent) => void) | undefined };
/** One place to go: a link with `href`, a button without it. */
export function NavItem<C extends ValidComponent = "a">(props: As<C, NavOwn>) {
  const own = props as As<"a", NavOwn>, tag = "href" in props ? "a" : "button", still = fixed(own, "as") && !own.as;
  const attrs = root(own, ["icon", "note", "active", "as", "children"], "kit-choice-item kit-nav-item", { get "aria-current"() { return own.active ? "page" : undefined; }, get type() { return own.type ?? (tag === "a" || own.as ? undefined : "button"); } });
  const inside = () => <>{/*@once*/ slot(own, "icon", icon => <span class="kit-nav-icon" aria-hidden="true">{icon()}</span>)}<span>{own.children}</span>{/*@once*/ slot(own, "note", note => <small>{note()}</small>)}</>;
  return still && tag === "a" ? <a {...attrs}>{/*@once*/ inside()}</a> : still ? <button {...attrs as Part<HTMLButtonElement>}>{/*@once*/ inside()}</button> : <Dynamic component={own.as ?? tag as "a"} {...attrs}>{inside()}</Dynamic>;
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
  const small = createMedia(props.narrow ?? "(max-width:760px)");
  const attrs = root(props, ["label", "header", "footer", "slim", "open", "onClose", "closeLabel", "narrow", "children", "parts"], "kit-sidebar");
  const inside = () => <>{dress(<div class="kit-sidebar-body">{props.children}</div>, props, "body")}{slot(props, "footer", footer => <div class="kit-sidebar-foot">{footer()}</div>)}</>;
  return <Show when={small()} fallback={<nav aria-label={props.label} {...attrs} data-slim={props.slim || undefined}>{slot(props, "header", header => <div class="kit-sidebar-head">{header()}</div>)}{inside()}</nav>}>
    <Sheet side="left" open={Boolean(props.open)} title={props.header ?? props.label} aria-label={props.label} closeLabel={props.closeLabel ?? "Close"} onClose={() => props.onClose?.()}><nav aria-label={props.label} {...attrs} data-sheet="">{inside()}</nav></Sheet></Show>;
}
