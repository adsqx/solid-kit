/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { createContext, useContext, useId, useState, useSyncExternalStore } from "react";
import { ChevronIcon } from "./icons";
import { cls, has, part, type Part, type Native, type Slot } from "./presentation";
import "../../src/card.css";

export type CardParts = { header?: Part<HTMLElement> | undefined; title?: Part<HTMLHeadingElement> | undefined; hint?: Part<HTMLParagraphElement> | undefined; actions?: Part<HTMLDivElement> | undefined; footer?: Part<HTMLElement> | undefined };
export type CardProps = Omit<Part<HTMLElement>, "title" | "children"> & {
  parts?: CardParts | undefined;
  as?: "section" | "article" | "aside" | "div" | "li" | "form" | undefined;
  /** plain: page surface, raised: lifted, glass: over content, ghost: no surface, accent: tinted. */
  tone?: "plain" | "raised" | "glass" | "ghost" | "accent" | undefined;
  eyebrow?: Slot; title?: Slot; hint?: Slot; actions?: Slot; footer?: Slot; children?: Slot;
  level?: 2 | 3 | 4 | undefined;
  label?: string | undefined;
};
type HeaderProps = Pick<CardProps, "eyebrow" | "title" | "hint" | "actions" | "level" | "parts"> & { id?: string | undefined };

export function CardHeader({ eyebrow, title, hint, actions, level = 3, parts, id }: HeaderProps) {
  if (!has(title) && !has(eyebrow) && !has(hint) && !has(actions)) return null;
  const Heading = `h${level}` as const;
  return <header {...part("kit-card-head", parts?.header)} data-hint={has(hint) || undefined} data-actions={has(actions) || undefined}>
    <div>
      {has(eyebrow) && <span className="kit-eyebrow">{eyebrow}</span>}
      {has(title) && <Heading {...part("kit-title", parts?.title)} id={id ?? parts?.title?.id}>{title}</Heading>}
      {has(hint) && <p {...part("kit-hint", parts?.hint)}>{hint}</p>}
    </div>
    {has(actions) && <div {...part("kit-actions", parts?.actions)}>{actions}</div>}
  </header>;
}
export function Card({ as = "section", label, tone = "plain", eyebrow, title, hint, actions, level, footer, parts, children, className, ...rest }: CardProps) {
  const generated = useId(), id = parts?.title?.id ?? generated, Tag = as as "section";
  const name = rest["aria-label"] ?? label;
  return <Tag {...rest} className={cls("kit-card", className)} data-tone={tone} aria-label={name}
    aria-labelledby={rest["aria-labelledby"] ?? (name || !has(title) ? undefined : id)}>
    {(title !== undefined || eyebrow !== undefined || hint !== undefined || actions !== undefined) &&
      <CardHeader {...{ title, eyebrow, hint, actions, level, parts, id }}/>}
    {children}
    {has(footer) && <footer {...part("kit-card-foot", parts?.footer)}>{footer}</footer>}
  </Tag>;
}

type FoldProps = Omit<Native<"details">, "title"> & { title: Slot; badge?: Slot; parts?: { summary?: Part<HTMLElement> | undefined; body?: Part<HTMLDivElement> | undefined } | undefined };
const OneOpen = /* @__PURE__ */ createContext<string | undefined>(undefined), never = () => () => {};
export function Fold({ title, badge, className, parts, children, name, ...rest }: FoldProps) {
  const group = useContext(OneOpen);
  return <details {...rest} name={name ?? group} className={cls("kit-fold", className)}>
    <summary {...parts?.summary}><span className="kit-title">{title}</span>{badge}<ChevronIcon/></summary>
    <div {...part("kit-fold-body", parts?.body)}>{group ? <OneOpen value={undefined}>{children}</OneOpen> : children}</div>
  </details>;
}
export function FoldCard({ tone = "plain", className, ...rest }: FoldProps & { tone?: CardProps["tone"] }) {
  return <Fold {...rest} className={cls("kit-card", className)} data-tone={tone}/>;
}
export function Accordion({ single, items, className, children, ...rest }: Part<HTMLDivElement> & { single?: boolean | undefined; items?: readonly { id: string; title: Slot; body: Slot; open?: boolean | undefined }[] | undefined }) {
  // The browser keeps one open of all that have the same name on the page, and another root there counts from the same start.
  const id = useId(), [own] = useState(Math.random), name = useSyncExternalStore(never, () => id + own, () => id);
  return <div {...rest} className={cls("kit-accordion", className)}><OneOpen value={single ? name : undefined}>
    {items?.map(({ id, title, open, body }) => <Fold key={id} id={id} title={title} open={open}>{body}</Fold>)}{children}
  </OneOpen></div>;
}
