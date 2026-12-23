import { For, Show, createMemo, createSignal, createUniqueId, splitProps, type JSX } from "solid-js";
import { AlertIcon, Badge, Card, Empty, KitButton, Popover } from "./index";
import { Row, Rows } from "./data";
import { part, type Part } from "./presentation";

export type Notice = {
  id: string;
  title: JSX.Element;
  note?: JSX.Element;
  lead?: JSX.Element;
  unread?: boolean;
};

export type NotificationsProps = {
  items: readonly Notice[];
  label: string;
  title?: JSX.Element;
  empty: JSX.Element;
  icon?: JSX.Element;
  actions?: JSX.Element;
  footer?: JSX.Element;
  renderRow?: (notice: Notice) => JSX.Element;
  triggerProps?: JSX.ButtonHTMLAttributes<HTMLButtonElement>;
  cardProps?: Part<HTMLElement>;
  listProps?: Part<HTMLUListElement>;
  unreadLabel?: (count: number) => string;
};

export function Notifications(props: NotificationsProps) {
  const [open, toggle] = createSignal(false);
  const target = createUniqueId();
  const button = part("kit-notification-trigger", () => props.triggerProps);
  const [own, attrs] = splitProps(button, ["onClick","children"]);
  const unread = createMemo(() => props.items.reduce((count, notice) => count + (notice.unread ? 1 : 0), 0));
  return <Popover open={open()} onClose={() => toggle(false)} label={props.label}
    panelId={target} trigger={<KitButton look="icon" {...attrs}
      aria-label={unread() && props.unreadLabel ? props.unreadLabel(unread()) : props.label}
      aria-haspopup="dialog" aria-expanded={open()} aria-controls={open() ? target : undefined}
      onClick={event => {
        if (typeof own.onClick === "function") own.onClick(event);
        else if (own.onClick) own.onClick[0](own.onClick[1], event);
        if (!event.defaultPrevented) toggle(!open());
      }}>
      {props.icon ?? <AlertIcon/>}
      <Show when={unread()}>{n => <Badge aria-hidden="true" class="kit-notification-count">{n()}</Badge>}</Show>
    </KitButton>}>
      <Card {...props.cardProps} tone="ghost" title={props.title ?? props.label} actions={props.actions} footer={props.footer}>
        <Show when={props.items.length} fallback={<Empty title={props.empty}/>}>
          <Rows {...props.listProps} label={props.label}>
            <For each={props.items}>{notice => props.renderRow
              ? props.renderRow(notice)
              : <Row title={notice.title} note={notice.note} lead={notice.lead}/>}</For>
          </Rows>
        </Show>
      </Card>
    </Popover>;
}
