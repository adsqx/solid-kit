// The bell. Nothing of its own: a Popover with a Card, Rows and a Badge, the same ones as everywhere else on the page.
import { Show, createMemo, splitProps, type JSX } from "solid-js";
import { KitButton } from "./button";
import { Card } from "./card";
import { Row, Rows } from "./data";
import { Each } from "./each";
import { AlertIcon } from "./icons";
import { Popover } from "./popover";
import { bag, cls, invoke, type Data, type Part } from "./presentation";
import { Badge } from "./badge";
import { Empty } from "./wait";
import "./notifications.css";

export type Notice = {
  id: string;
  title: JSX.Element;
  note?: JSX.Element;
  lead?: JSX.Element;
  unread?: boolean | undefined;
};

export type NotificationsProps = {
  items: readonly Notice[];
  label: string;
  title?: JSX.Element;
  empty: JSX.Element;
  icon?: JSX.Element;
  actions?: JSX.Element;
  footer?: JSX.Element;
  renderRow?: ((notice: Notice) => JSX.Element) | undefined;
  triggerProps?: JSX.ButtonHTMLAttributes<HTMLButtonElement> & Data | undefined;
  cardProps?: Part<HTMLElement> | undefined;
  listProps?: Part<HTMLUListElement> | undefined;
  unreadLabel?: ((count: number) => string) | undefined;
};

export function Notifications(props: NotificationsProps) {
  const [own, button] = splitProps(bag(props, "triggerProps"), ["onClick", "children", "class"]);
  const unread = createMemo(() => props.items.reduce((count, notice) => count + (notice.unread ? 1 : 0), 0));
  return <Popover label={props.label} trigger={open => <KitButton look="icon" {...button} {...open} class={cls("kit-notification-trigger", own.class)}
      aria-label={unread() && props.unreadLabel ? props.unreadLabel(unread()) : props.label} onClick={event => { invoke(own.onClick, event); open.onClick(event); }}>
      {props.icon ?? <AlertIcon/>}<Show when={unread()}>{count => <Badge aria-hidden="true" class="kit-notification-count">{count()}</Badge>}</Show></KitButton>}>
    <Card {...props.cardProps} tone="ghost" title={props.title ?? props.label} actions={props.actions} footer={props.footer}>
      <Show when={props.items.length} fallback={<Empty title={props.empty}/>}>
        <Rows {...props.listProps} label={props.label}><Each of={props.items} by={notice => notice.id}>{notice => props.renderRow
          ? <>{props.renderRow(notice())}</> : <Row data-unread={notice().unread || undefined} title={notice().title} note={notice().note} lead={notice().lead}/>}</Each></Rows></Show></Card></Popover>;
}
