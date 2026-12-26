// Ways through an app. Rows of a sidebar and of a menu are the same element with the same look.
import { Dynamic, For, Show, createSignal, onCleanup, untrack, watch, type ValidComponent } from "#solid";
import { KitLink } from "./button";
import { Sheet } from "./dialog";
import { dress, fixed, give, passed, root, slot, type As, type Part, type Slot } from "./presentation";
import "./list.css";
import "./navigation.css";

export { Pagination } from "./pagination";

/** The way back up. The last one is the page itself. `as` takes a router's link. */
export function Breadcrumb(props: Omit<Part<HTMLElement>, "children"> & { label?: string | undefined; items: readonly { label: Slot; href?: string | undefined }[]; as?: ValidComponent | undefined }) {
  const attrs = root(props, ["label", "items", "as"], "kit-crumbs");
  return <nav aria-label={props.label ?? "Breadcrumb"} {...attrs}><ol><For each={props.items}>{(item, index) => <li>
    <Show when={item.href !== undefined && index() < props.items.length - 1} fallback={<span aria-current={index() === props.items.length - 1 ? "page" : undefined}>{item.label}</span>}><KitLink as={props.as as "a"} href={item.href}>{item.label}</KitLink></Show></li>}</For></ol></nav>;
}

/** 1 … 4 5 6 … 20. With `href` the pages are links. */
/** Top navigation: links next to each other, and Popover for the ones that open a card. */
export function NavMenu(props: Part<HTMLElement> & { label: string }) {
  const attrs = root(props, ["label"], "kit-nav");
  return <nav aria-label={props.label} {...attrs}/>;
}

type NavOwn = { icon?: Slot; note?: Slot; active?: boolean | undefined; children?: Slot; href?: string | undefined; onClick?: ((event: MouseEvent) => void) | undefined };
/** One place to go: a link with `href`, a button without it. */
export function NavItem<C extends ValidComponent = "a">(props: As<C, NavOwn>) {
  const own = props as As<"a", NavOwn>, tag = passed(props, "href") ? "a" : "button", still = fixed(own, "as") && !own.as;
  const attrs = root(own, ["icon", "note", "active", "as", "children"], "kit-choice-item kit-nav-item", { get "aria-current"() { return own.active ? "page" : undefined; }, get type() { return own.type ?? (tag === "a" || own.as ? undefined : "button"); } });
  const inside = () => <>{/*@once*/ slot(own, "icon", icon => <span class="kit-nav-icon" aria-hidden="true">{icon()}</span>)}<span>{own.children}</span>{/*@once*/ slot(own, "note", note => <small>{note()}</small>)}</>;
  return still && tag === "a" ? <a {...attrs}>{/*@once*/ untrack(inside)}</a> : still ? <button {...attrs as Part<HTMLButtonElement>}>{/*@once*/ untrack(inside)}</button> : <Dynamic component={own.as ?? tag as "a"} {...attrs}>{inside()}</Dynamic>;
}
export const NavGroup = (props: { title?: Slot; children: Slot }) => <div class="kit-nav-group" role="group">{slot(props, "title", title => <div class="kit-choice-label">{title()}</div>)}{props.children}</div>;

/** True while the media query holds. A number instead: while `box` is not wider than that. A function is read again when it changes. */
export function createMedia(query: string | number | (() => string | number), box?: () => Element | null | undefined) {
  const [holds, set] = createSignal(false);
  watch(typeof query === "function" ? query : () => query, now => {
    const media = typeof now === "string" ? matchMedia(now) : undefined, node = box?.() as Element, look = () => { set(media ? media.matches : node.clientWidth <= (now as number)); }, size = media ?? new ResizeObserver(look);
    look();
    if (size instanceof ResizeObserver) size.observe(node); else size.onchange = look;
    onCleanup(() => size instanceof ResizeObserver ? size.disconnect() : size.onchange = null);
  });
  return holds;
}
/** The side of an app. `slim` leaves only the icons. On a narrow screen it is a Sheet that `open` shows. */
export function Sidebar(props: Part<HTMLElement> & { label: string; header?: Slot; footer?: Slot; slim?: boolean | undefined; open?: boolean | undefined; onClose?: (() => void) | undefined; closeLabel?: string | undefined; /** Media query of a narrow screen, or a number: narrow is when the place it stands in is not wider than so many pixels. */ narrow?: string | number | undefined; parts?: { body?: Part<HTMLDivElement> | undefined } | undefined }) {
  // In a sheet it stands somewhere else, so the place is kept from the first time.
  let side: HTMLElement | undefined, place: Element | null | undefined;
  const small = createMedia(() => props.narrow ?? "(max-width:760px)", () => place ??= side?.parentElement), hold = (element: HTMLElement) => { side = element; give(props.ref, element); };
  const attrs = root(props, ["label", "header", "footer", "slim", "open", "onClose", "closeLabel", "narrow", "children", "parts", "ref"], "kit-sidebar");
  const inside = () => <>{dress(<div class="kit-sidebar-body">{props.children}</div>, props, "body")}{slot(props, "footer", footer => <div class="kit-sidebar-foot">{footer()}</div>)}</>;
  return <Show when={small()} fallback={<nav aria-label={props.label} {...attrs} ref={hold} data-slim={props.slim || undefined}>{slot(props, "header", header => <div class="kit-sidebar-head">{header()}</div>)}{inside()}</nav>}>
    <Sheet side="left" open={Boolean(props.open)} title={props.header ?? props.label} aria-label={props.label} closeLabel={props.closeLabel ?? "Close"} onClose={() => props.onClose?.()}><nav aria-label={props.label} {...attrs} ref={hold} data-sheet="">{inside()}</nav></Sheet></Show>;
}
