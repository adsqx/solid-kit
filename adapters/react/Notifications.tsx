/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useMemo, Fragment } from "react";
import { KitButton } from "./button";
import { Card } from "./card";
import { Row, Rows } from "./data";
import { AlertIcon } from "./icons";
import { Popover } from "./popover";
import { cls, type Native, type Part, type Slot } from "./presentation";
import { Badge } from "./badge";
import { Empty } from "./wait";
import "../../src/notifications.css";

export type Notice = {
  id: string;
  title: Slot;
  note?: Slot;
  lead?: Slot;
  unread?: boolean | undefined;
};

export type NotificationsProps = {
  items: readonly Notice[];
  label: string;
  title?: Slot;
  empty: Slot;
  icon?: Slot;
  actions?: Slot;
  footer?: Slot;
  renderRow?: ((notice: Notice) => Slot) | undefined;
  triggerProps?: Native<"button"> | undefined;
  cardProps?: Part<HTMLElement> | undefined;
  listProps?: Part<HTMLUListElement> | undefined;
  unreadLabel?: ((count: number) => string) | undefined;
};

export function Notifications(props: NotificationsProps) {
  const { triggerProps, label, items, unreadLabel, icon, cardProps, title, actions, footer, empty, listProps, renderRow } = props;
  const unread = useMemo(() => items.reduce((count, item) => count + (item.unread ? 1 : 0), 0), [items]);
  return <Popover label={label} trigger={open => <KitButton look="icon" {...triggerProps} {...open} className={cls("kit-notification-trigger", triggerProps?.className)}
    aria-label={unread && unreadLabel ? unreadLabel(unread) : label} onClick={event => { triggerProps?.onClick?.(event); open.onClick(event); }}>
    {icon ?? <AlertIcon/>}{unread > 0 && <Badge aria-hidden="true" className="kit-notification-count">{unread}</Badge>}</KitButton>}>
    <Card {...cardProps} tone="ghost" title={title ?? label} actions={actions} footer={footer}>
      {items.length ? <Rows {...listProps} label={label}>{items.map(item => renderRow ? <Fragment key={item.id}>{renderRow(item)}</Fragment>
        : <Row key={item.id} data-unread={item.unread || undefined} title={item.title} note={item.note} lead={item.lead}/>)}</Rows> : <Empty title={empty}/>}
    </Card>
  </Popover>;
}
