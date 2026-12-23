// The one surface of the kit: a page card, the list under a bell, a menu, a calendar and a chat bubble are all this element.
import { children, createContext, createUniqueId, splitProps, useContext, type Accessor, type JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import { Each } from "./each";
import { ChevronIcon } from "./icons";
import { cls, fixed, has, once, part, root, slot, when, type Part, type Slot } from "./presentation";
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
type HeaderProps = Pick<CardProps, "eyebrow" | "title" | "hint" | "actions" | "level" | "parts"> & { id?: string | undefined };

export function CardHeader(props: HeaderProps) { return header(props, once(props, "title"), () => props.id); }

function header(props: HeaderProps, title: Accessor<Slot>, id: Accessor<string | undefined>) {
  // Hint and actions may be fragments that turn out empty: look at what they resolve to.
  const full = (key: "hint" | "actions") => fixed(props, key) ? once(props, key) : children(() => props[key]);
  const eyebrow = once(props, "eyebrow"), hint = full("hint"), actions = full("actions");
  const hinted = () => has(hint()) || undefined, active = () => has(actions()) || undefined;
  const still = { title: fixed(props, "title"), eyebrow: fixed(props, "eyebrow"), hint: fixed(props, "hint"), actions: fixed(props, "actions") };
  return when(still.title && still.eyebrow && still.hint && still.actions, () => has(title()) || has(eyebrow()) || has(actions()) || has(hint()), () => {
    const head = part("kit-card-head", props, "header"), heading = part("kit-title", props, "title"), note = part("kit-hint", props, "hint"), tools = part("kit-actions", props, "actions");
    return <header {...head} data-hint={hinted()} data-actions={active()}>
      <div>
        {when(still.eyebrow, () => has(eyebrow()), () => <span class="kit-eyebrow">{eyebrow()}</span>)}
        {when(still.title, () => has(title()), () => <Dynamic component={`h${props.level ?? 3}`} {...heading} id={id()}>{title()}</Dynamic>)}
        {when(still.hint, () => has(hint()), () => <p {...note}>{hint()}</p>)}
      </div>
      {when(still.actions, () => has(actions()), () => <div {...tools}>{actions()}</div>)}
    </header>;
  });
}

export function Card(props: CardProps) {
  const id = createUniqueId(), title = once(props, "title");
  const [own, rest] = splitProps(props, ["as", "tone", "eyebrow", "title", "hint", "actions", "footer", "children", "label", "level", "parts", "aria-label", "aria-labelledby"]);
  const attrs = root("kit-card", rest), foot = part("kit-card-foot", own, "footer");
  const headed = "title" in own || "eyebrow" in own || "hint" in own || "actions" in own;
  const inside = () => <>
    {headed && header(own, title, () => id)}
    {own.children}
    {slot(own, "footer", footer => <footer {...foot}>{footer()}</footer>)}
  </>;
  return <Dynamic component={own.as ?? "section"} {...attrs} data-tone={own.tone ?? "plain"}
    aria-label={own["aria-label"] ?? own.label}
    aria-labelledby={own["aria-labelledby"] ?? (own["aria-label"] || own.label || !has(title()) ? undefined : id)}>{inside()}</Dynamic>;
}

type FoldProps = Omit<JSX.DetailsHtmlAttributes<HTMLDetailsElement>, "title"> & { title: Slot; badge?: Slot; parts?: { summary?: Part<HTMLElement> | undefined; body?: Part<HTMLDivElement> | undefined } | undefined };
const free = () => undefined, OneOpen = createContext<() => string | undefined>(free);
/** Native details: the keyboard and find-in-page work, the browser animates the height where it can. */
export function Fold(props: FoldProps) {
  const [own, rest] = splitProps(props, ["title", "badge", "children", "parts"]);
  const attrs = root("kit-fold", rest), summary = part("", own, "summary"), body = part("kit-fold-body", own, "body"), group = useContext(OneOpen);
  return <details {...attrs} name={attrs.name ?? group()}><summary {...summary}><span class="kit-title">{own.title}</span>{own.badge}<ChevronIcon/></summary><div {...body}>{group === free ? own.children : <OneOpen.Provider value={free}>{own.children}</OneOpen.Provider>}</div></details>;
}
/** A card whose body folds under its title. */
export function FoldCard(props: FoldProps & { tone?: CardProps["tone"] }) {
  const [own, rest] = splitProps(props, ["tone", "class"]);
  return <Fold {...rest} class={cls("kit-card", own.class)} data-tone={own.tone ?? "plain"}/>;
}
/** Folds under each other. `single`: opening one closes the one before (the browser does it, by name). */
export function Accordion(props: Part<HTMLDivElement> & { single?: boolean | undefined; items?: readonly { id: string; title: Slot; body: Slot; open?: boolean | undefined }[] | undefined }) {
  const name = createUniqueId(), [own, rest] = splitProps(props, ["single", "items", "children"]), attrs = root("kit-accordion", rest);
  return <div {...attrs}><OneOpen.Provider value={() => own.single ? name : undefined}>
    <Each of={own.items ?? []} by={item => item.id}>{item => <Fold id={item().id} title={item().title} open={item().open}>{item().body}</Fold>}</Each>{own.children}</OneOpen.Provider></div>;
}
