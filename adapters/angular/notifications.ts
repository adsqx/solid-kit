import { ChangeDetectionStrategy, Component, Input } from "@angular/core";
import { AlertIcon, Icon } from "./icons.js";
import { Popover } from "./popup.js";
import { Badge, Card, Empty } from "./primitives.js";
import { Row, Rows } from "./data.js";

export type Notice={id:string;title:string;note?:string;unread?:boolean};
@Component({selector:"kit-notifications",changeDetection:ChangeDetectionStrategy.OnPush,host:{"[attr.title]":"null"},imports:[Popover,Icon,Badge,Card,Rows,Row,Empty],
  template:`<kit-popover [label]="unread && unreadLabel ? unreadLabel(unread) : label" align="end" triggerLook="icon" triggerClass="kit-notification-trigger">
    <svg kitTrigger [kitIcon]="bell"/>
    @if (unread) {<span kitTrigger kitBadge aria-hidden="true" class="kit-notification-count">{{unread}}</span>}
    <section kitCard tone="ghost" [title]="title ?? label" [footer]="footer">
      <ul kitRows [label]="label">@for (item of items; track item.id) {
        <li kitRow [title]="item.title" [note]="item.note" [attr.data-unread]="item.unread || null"></li>
      }</ul>
      @if (!items.length) {<kit-empty [title]="empty"/>}
    </section>
  </kit-popover>`})
export class Notifications {
  readonly bell=AlertIcon;
  @Input({required:true}) label!:string;
  @Input() items:readonly Notice[]=[];
  @Input() unreadLabel?:(count:number)=>string;
  @Input() title?:string;
  @Input() footer?:string;
  @Input() empty="No notifications";
  unread=0;
  ngOnChanges() { this.unread=this.items.reduce((n,item)=>n+Number(!!item.unread),0); }
}
