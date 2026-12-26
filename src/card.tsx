// The one surface of the kit: a page card, the list under a bell, a menu, a calendar and a chat bubble are all this element.
import { Dynamic, createContext, createUniqueId, hydrating, isServer, splitProps, untrack, useContext, type Accessor, type JSX } from "#solid";
import { Each } from "./each";
import { ChevronIcon } from "./icons";
import { cls, dress, fixed, has, once, passed, root, slot, when, type Part, type Slot } from "./presentation";
import "./card.css";

export type CardParts = { header?: Part<HTMLElement> | undefined; title?: Part<HTMLHeadingElement> | undefined; hint?: Part<HTMLParagraphElement> | undefined; actions?: Part<HTMLDivElement> | undefined; footer?: Part<HTMLElement> | undefined };
export type CardProps = Omit<Part<HTMLElement>, "title" | "children"> & {
  parts?: CardParts | undefined;
  as?: "section" | "article" | "aside" | "div" | "li" | "form" | undefined;
  /** plain: page surface, raised: lifted, glass: over content, ghost: no surface, accent: tinted. */
  tone?: "plain" | "raised" | "glass" | "ghost" | "accent" | undefined;
  eyebrow?: Slot; title?: Slot; hint?: Slot; actions?: Slot; footer?: Slot; children?: Slot;
  level?: 2 | 3 | 4 | undefined;
  label?: string | undefined;
  role?: JSX.HTMLAttributes<HTMLElement>["role"];
};
type HeaderProps = Pick<CardProps, "eyebrow" | "title" | "hint" | "actions" | "level" | "parts"> & { id?: Part<HTMLElement>["id"] };

export function CardHeader(props: HeaderProps) { return header(props, once(props, "title"), () => props.id); }

function header(props: HeaderProps, title: Accessor<Slot>, id: Accessor<Part<HTMLElement>["id"]>) {
  const eyebrow = once(props, "eyebrow"), hint = once(props, "hint"), actions = once(props, "actions"), still = (key: "title" | "eyebrow" | "hint" | "actions") => fixed(props, key);
  const words = () => <>{title()}</>;
  // A template for each level: one tag that is not known before costs as much as the rest of the header.
  const headings = { 2: () => <h2 class="kit-title" id={id()}>{words()}</h2>, 3: () => <h3 class="kit-title" id={id()}>{words()}</h3>, 4: () => <h4 class="kit-title" id={id()}>{words()}</h4> };
  return when(still("title") && still("eyebrow") && still("hint") && still("actions"), () => has(title()) || has(eyebrow()) || has(actions()) || has(hint()), () => dress(
    <header class="kit-card-head" data-hint={has(hint()) || undefined} data-actions={has(actions()) || undefined}>
      <div>
        {/*@once*/ when(still("eyebrow"), () => has(eyebrow()), () => <span class="kit-eyebrow">{eyebrow()}</span>)}
        {/*@once*/ when(still("title"), () => has(title()), () => dress(headings[props.level ?? 3](), props, "title"))}
        {/*@once*/ when(still("hint"), () => has(hint()), () => dress(<p class="kit-hint">{hint()}</p>, props, "hint"))}
      </div>
      {/*@once*/ when(still("actions"), () => has(actions()), () => dress(<div class="kit-actions">{actions()}</div>, props, "actions"))}
    </header>, props, "header"));
}

export function Card(props: CardProps) {
  const id = createUniqueId(), title = once(props, "title");
  const attrs = root(props, ["as", "tone", "eyebrow", "title", "hint", "actions", "footer", "children", "label", "level", "parts", "aria-label", "aria-labelledby"], "kit-card", {
    get "data-tone"() { return props.tone ?? "plain"; },
    get "aria-label"() { return props["aria-label"] ?? props.label; },
    get "aria-labelledby"() { return props["aria-labelledby"] ?? (props["aria-label"] || props.label || !has(title()) ? undefined : id); },
  });
  const inside = () => <>
    {/*@once*/ (passed(props, "title") || passed(props, "eyebrow") || passed(props, "hint") || passed(props, "actions")) && header(props, title, () => id)}
    {props.children}
    {/*@once*/ slot(props, "footer", footer => dress(<footer class="kit-card-foot">{footer()}</footer>, props, "footer"))}
  </>;
  const tag = fixed(props, "as") ? props.as ?? "section" : undefined;
  return tag === "section" ? <section {...attrs}>{/*@once*/ untrack(inside)}</section> : tag === "div" ? <div {...attrs as Part<HTMLDivElement>}>{/*@once*/ untrack(inside)}</div> : <Dynamic component={props.as ?? "section"} {...attrs}>{inside()}</Dynamic>;
}

type FoldProps = Omit<JSX.DetailsHtmlAttributes<HTMLDetailsElement>, "title"> & { title: Slot; badge?: Slot; parts?: { summary?: Part<HTMLElement> | undefined; body?: Part<HTMLDivElement> | undefined } | undefined };
const free = () => undefined, OneOpen = createContext<() => string | undefined>(free);
/** Native details: the keyboard and find-in-page work, the browser animates the height where it can. */
export function Fold(props: FoldProps) {
  const group = useContext(OneOpen), attrs = root(props, ["title", "badge", "children", "parts", "name"], "kit-fold", { get name() { return props.name ?? group(); } });
  return <details {...attrs}>{/*@once*/ dress(<summary><span class="kit-title">{props.title}</span>{props.badge}<ChevronIcon/></summary>, props, "summary")}{/*@once*/ dress(<div class="kit-fold-body">{group === free ? props.children : <OneOpen.Provider value={free}>{props.children}</OneOpen.Provider>}</div>, props, "body")}</details>;
}
/** A card whose body folds under its title. */
export function FoldCard(props: FoldProps & { tone?: CardProps["tone"] }) {
  const [own, rest] = splitProps(props, ["tone", "class"]);
  return <Fold {...rest} class={cls("kit-card", own.class)} data-tone={own.tone ?? "plain"}/>;
}
/** Folds under each other. `single`: opening one closes the one before (the browser does it, by name). */
export function Accordion(props: Part<HTMLDivElement> & { single?: boolean | undefined; items?: readonly { id: string; title: Slot; body: Slot; open?: boolean | undefined }[] | undefined }) {
  // The browser keeps one open of all that have the same name on the page, and another copy of the kit there counts from the same start.
  const name = createUniqueId() + (isServer || hydrating() ? "" : Math.random()), attrs = root(props, ["single", "items", "children"], "kit-accordion");
  return <div {...attrs}><OneOpen.Provider value={() => props.single ? name : undefined}>
    <Each of={props.items ?? []} by={item => item.id}>{item => <Fold id={item().id} title={item().title} open={item().open}>{item().body}</Fold>}</Each>{props.children}</OneOpen.Provider></div>;
}
