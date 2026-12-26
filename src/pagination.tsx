// Page numbers with the far ones left out: buttons, or links when there is an href. Its own file, so that a table with pages
// does not bring the sidebar and its dialog with it.
import { For, Show, createMemo, flag, type ValidComponent } from "#solid";
import { KitButton, KitLink } from "./button";
import { BackIcon, NextIcon } from "./icons";
import { root, type Part, type Slot } from "./presentation";
import "./pagination.css";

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
    return <Show when={props.href && there()} fallback={<KitButton look="quiet" aria-disabled={flag(!there() || undefined)} {...same}>{content()}</KitButton>}><KitLink look="quiet" as={props.as as "a"} href={props.href!(page())} {...same}>{content()}</KitLink></Show>;
  };
  return <nav aria-label={props.label ?? "Pages"} {...attrs}>
    {go(() => props.page - 1, () => <BackIcon/>, () => props.backLabel ?? "Previous page")}
    <For each={shown()}>{page => typeof page === "number" ? go(() => page, () => page) : <span aria-hidden="true">…</span>}</For>
    {go(() => props.page + 1, () => <NextIcon/>, () => props.nextLabel ?? "Next page")}</nav>;
}
