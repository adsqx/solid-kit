import { ChangeDetectionStrategy, Component, Directive, ElementRef, EventEmitter, Input, Output, ViewChild, afterNextRender, booleanAttribute } from "@angular/core";
import { Row, Rows } from "./data.js";
import { AlertIcon, CloseIcon, Icon } from "./icons.js";
import { Badge, Card, Empty, KitButton, type ButtonLook } from "./primitives.js";
import { hostElement, uid, windows, windowsChanged } from "./shared.js";

export type Side = "top"|"bottom"|"left"|"right";
export type Align = "start"|"center"|"end";
type Placement = {side?:Side; align?:Align; gap?:number};
const across={top:"bottom",bottom:"top",left:"right",right:"left"} as const, edge=8;

/** Keep the top-layer element in its original DOM tree so it inherits the theme. */
export type Box = {left:number;top:number;right:number;bottom:number;width:number;height:number};
export function anchorPanel(panel:HTMLElement,anchor:Element | Box,placement:Placement={}) {
  const rtl = getComputedStyle(panel).direction === "rtl";
  let width = 0, height = 0;
  const put = (name:string, value:string) => { if (panel.style.getPropertyValue(name) !== value) panel.style.setProperty(name,value); };
  const measure = () => {
    const at = anchor instanceof Element ? anchor.getBoundingClientRect() : anchor, {side:wanted="bottom",align="start",gap=6}=placement;
    put("--kit-anchor",Math.round(at.width)+"px");
    width=panel.offsetWidth;
    height=Math.max(panel.offsetHeight,panel.scrollHeight);
    const wide = document.documentElement.clientWidth, high = window.innerHeight;
    const room = { bottom: high - at.bottom - gap - edge, top: at.top - gap - edge, right: wide - at.right - gap - edge, left: at.left - gap - edge };
    const first = rtl && (wanted === "left" || wanted === "right") ? across[wanted] : wanted, upright = first === "top" || first === "bottom";
    const side = room[first] >= (upright ? height : width) || room[first] >= room[across[first]] ? first : across[first];
    const most = upright ? Math.max(96, room[side]) : high - 2 * edge, tall = Math.min(height, most);
    const from = align === "center" ? "center" : (align === "end") !== (rtl && upright) ? "end" : "start";
    const line = (low: number, high: number, size: number) => from === "start" ? low : from === "end" ? high - size : (low + high - size) / 2;
    const x = side === "right" ? at.right + gap : side === "left" ? at.left - gap - width : line(at.left, at.right, width);
    const y = side === "bottom" ? at.bottom + gap : side === "top" ? at.top - gap - tall : line(at.top, at.bottom, tall);
    put("left", Math.round(Math.max(edge, Math.min(x, wide - width - edge))) + "px");
    put("top", Math.round(Math.max(edge, Math.min(y, high - tall - edge))) + "px");
    put("--kit-room", Math.round(most) + "px");
    put("--kit-anchor", Math.round(at.width) + "px");
    if (panel.dataset["side"] !== side) panel.dataset["side"] = side;
  };
  measure();
  const resize=new ResizeObserver(measure);
  if (anchor instanceof Element) resize.observe(anchor);
  resize.observe(panel);
  const scroll=(event:Event)=>{ if (!panel.contains(event.target as Node)) measure(); };
  window.addEventListener("scroll",scroll,{capture:true,passive:true});
  window.addEventListener("resize",measure);
  return ()=>{ resize.disconnect(); window.removeEventListener("scroll",scroll,true); window.removeEventListener("resize",measure); };
}

@Directive({selector:"[kitPopup]",host:{popover:"auto","(toggle)":"sync()"}})
export class Popup {
  private readonly panel=hostElement();
  private cleanup?:()=>void;
  @Input({required:true}) kitPopup!:HTMLElement;
  /** A point or a box to stand at in place of the element. */
  @Input() anchorAt?:() => Box | undefined;
  @Input() side:Side="bottom";
  @Input() align:Align="start";
  @Input() gap=6;
  @Output() readonly visibleChange=new EventEmitter<boolean>();
  sync() {
    this.cleanup?.();
    const open=this.panel.matches(":popover-open");
    this.cleanup=open ? anchorPanel(this.panel,this.anchorAt?.() ?? this.kitPopup,this) : undefined;
    this.visibleChange.emit(open);
  }
  ngOnDestroy() { this.cleanup?.(); }
}

@Component({selector:"kit-popover",changeDetection:ChangeDetectionStrategy.OnPush,imports:[KitButton,Popup],
  host:{class:"kit-popover"},
  template:`<button #trigger kitButton [look]="triggerLook" [class]="triggerClass" [attr.popovertarget]="id" [attr.aria-label]="label" [attr.aria-controls]="id"
      aria-haspopup="dialog" [attr.aria-expanded]="shown">{{text}}<ng-content select="[kitTrigger]"/></button>
    <div [id]="id" #panel class="kit-card kit-popover-panel" data-tone="raised" role="dialog" [attr.aria-label]="label"
      [kitPopup]="trigger" [side]="side" [align]="align" [gap]="gap" (visibleChange)="sync($event)">
      <ng-content/>
    </div>`})
export class Popover {
  readonly id=uid();
  shown=false;
  @Input({required:true}) label!:string;
  @Input() text?:string;
  @Input() triggerLook:ButtonLook="soft";
  @Input() triggerClass="";
  @Input() side:Side="bottom";
  @Input() align:Align="start";
  @Input() gap=6;
  @Output() readonly openChange=new EventEmitter<boolean>();
  @ViewChild("panel") private panel!:ElementRef<HTMLElement>;
  sync(open:boolean) { this.shown=open; this.openChange.emit(open); }
  close() { this.panel.nativeElement.hidePopover(); }
  show() { this.panel.nativeElement.showPopover(); }
}

@Component({selector:"kit-hover-card,kit-tooltip",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Popup],
  host:{class:"kit-hover","(pointerenter)":"show()","(pointerleave)":"hide()","(focusin)":"show()","(focusout)":"hide()"},
  template:`<span #target [attr.aria-describedby]="id"><ng-content select="[kitTrigger]"/></span>
    <div #panel [id]="id" [kitPopup]="target" [side]="side" [align]="align" [class]="tooltip ? 'kit-tooltip' : 'kit-popover-panel kit-card'"
      data-tone="raised" [attr.role]="tooltip ? 'tooltip' : 'dialog'">{{text}}<ng-content/></div>`})
export class HoverCard {
  readonly id=uid();
  readonly tooltip=hostElement().localName==="kit-tooltip";
  @Input() text?:string;
  @Input() side:Side="top";
  @Input() align:Align="center";
  @Input() delay=180;
  @ViewChild("panel") private panel!:ElementRef<HTMLElement>;
  private timer?:ReturnType<typeof setTimeout>;
  show() { clearTimeout(this.timer); this.timer=setTimeout(()=>this.panel.nativeElement.showPopover(),this.delay); }
  hide() { clearTimeout(this.timer); this.timer=setTimeout(()=>this.panel.nativeElement.hidePopover(),100); }
  ngOnDestroy() { clearTimeout(this.timer); }
}
export { HoverCard as Tooltip };

const locks = new WeakMap<Document,{count:number;overflow:string;gutter:string}>();
function lock(doc:Document) {
  const root=doc.documentElement, style=root.style;
  const state=locks.get(doc) ?? {count:0,overflow:style.overflow,gutter:style.scrollbarGutter};
  if (!state.count++) {
    locks.set(doc,state);
    if (window.innerWidth>root.clientWidth) style.scrollbarGutter="stable";
    style.overflow="hidden";
  }
  return ()=>{
    if (--state.count) return;
    style.overflow=state.overflow;
    style.scrollbarGutter=state.gutter;
    locks.delete(doc);
  };
}

const modal=`<dialog #panel class="kit-dialog" [attr.data-side]="side" [attr.role]="alert ? 'alertdialog' : null"
  [attr.aria-labelledby]="id" [attr.aria-describedby]="description ? id+'-hint' : null"
  (keydown)="key($event)" (cancel)="cancel($event)" (close)="closed()" (pointerdown)="press($event)" (click)="click($event)">
  <header class="kit-dialog-head" (pointerdown)="drag($event)" (pointermove)="drag($event)"
    (pointerup)="drag($event)" (pointercancel)="drag($event)">
    <div><h2 class="kit-title" [id]="id" tabindex="-1">{{title}}</h2>
      @if (description) {<p class="kit-hint" [id]="id+'-hint'">{{description}}</p>}
    </div>
    @if (closeLabel && !alert) {<button kitButton look="icon" [attr.aria-label]="closeLabel" (click)="dismiss()"><svg [kitIcon]="cross"/></button>}
  </header>
  <div class="kit-dialog-body"><ng-content/></div>
  <footer class="kit-dialog-foot"><ng-content select="[kitFooter]"/>
    @if (alert) {
      <button kitButton autofocus (click)="dismiss()">{{cancelLabel}}</button>
      <button kitButton look="solid" [tone]="tone" [busy]="busy" [disabled]="busy" (click)="confirm.emit()">{{confirmLabel}}</button>
    }
  </footer>
</dialog>`;

@Component({selector:"kit-dialog",changeDetection:ChangeDetectionStrategy.OnPush,host:{"[attr.title]":"null"},imports:[Icon,KitButton],template:modal})
export class Dialog {
  readonly cross=CloseIcon;
  readonly id=uid();
  readonly alert:boolean=false;
  @Input({required:true}) title!:string;
  @Input() description?:string;
  @Input() closeLabel="Close";
  @Input() cancelLabel="Cancel";
  @Input() confirmLabel="Confirm";
  @Input() tone?:"up"|"down";
  @Input() side?:Side;
  @Input({transform:booleanAttribute}) outside=false;
  @Input({transform:booleanAttribute}) open=false;
  @Input({transform:booleanAttribute}) busy=false;
  @Output() readonly openChange=new EventEmitter<boolean>();
  @Output() readonly dismissRequest=new EventEmitter<void>();
  @Output() readonly confirm=new EventEmitter<void>();
  @ViewChild("panel",{static:true}) private panel!:ElementRef<HTMLDialogElement>;
  private ready=false;
  private unlock?:()=>void;
  private opener?:HTMLElement;
  private pressed=false;
  private start?:number;
  constructor() { afterNextRender(()=>{ this.ready=true; this.sync(); }); }
  ngOnChanges() { if (this.ready) queueMicrotask(()=>this.sync()); }
  ngOnDestroy() { this.ready=false; this.release(); }
  dismiss() { this.openChange.emit(false); this.dismissRequest.emit(); }
  key(event:KeyboardEvent) {
    if (event.key!=="Escape" || event.defaultPrevented || event.isComposing || this.panel.nativeElement.querySelector(":popover-open")) return;
    event.preventDefault();
    event.stopPropagation();
    this.dismiss();
  }
  cancel(event:Event) {
    if (event.target!==this.panel.nativeElement || event.defaultPrevented) return;
    event.preventDefault(); this.dismiss();
  }
  closed() {
    if (!this.ready || !this.open || this.panel.nativeElement.open) return;
    this.dismiss();
    this.sync();
  }
  press(event:MouseEvent) {
    const box=this.panel.nativeElement.getBoundingClientRect();
    this.pressed=event.target===this.panel.nativeElement && (event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom);
  }
  click(event:MouseEvent) {
    if (this.outside && !this.alert && this.pressed && event.target===this.panel.nativeElement) this.dismiss();
    this.pressed=false;
  }
  drag(event:PointerEvent) {
    if (this.side!=="top" && this.side!=="bottom") return;
    if (event.type==="pointerdown") {
      if ((event.target as Element).closest("a,button,input")) return;
      this.start=event.clientY;
      (event.currentTarget as Element).setPointerCapture(event.pointerId);
    } else if (this.start!=null) {
      const dir=this.side==="top" ? -1 : 1, n=Math.max(0,(event.clientY-this.start)*dir);
      this.panel.nativeElement.style.translate=event.type==="pointermove" ? "0 "+n*dir+"px" : "";
      if (event.type!=="pointermove") this.start=undefined;
      if (event.type==="pointerup" && n>80) this.dismiss();
    }
  }
  private sync() {
    if (!this.ready) return;
    if (!this.open) { this.release(); return; }
    const panel=this.panel.nativeElement;
    if (panel.open) return;
    if (!this.unlock) {
      this.opener=panel.ownerDocument.activeElement as HTMLElement;
      this.unlock=lock(panel.ownerDocument);
    }
    panel.showModal();
    windows.push(panel); for (const change of windowsChanged) change();
    (panel.querySelector<HTMLElement>("[autofocus]") ?? panel.querySelector<HTMLElement>("h2"))?.focus({preventScroll:true});
  }
  private release() {
    if (!this.unlock) return;
    const panel=this.panel.nativeElement;
    if (panel.open) panel.close();
    const at=windows.indexOf(panel); if (at>=0) windows.splice(at,1);
    for (const change of windowsChanged) change();
    this.unlock(); this.unlock=undefined;
    if (this.opener?.isConnected && panel.ownerDocument.activeElement===panel.ownerDocument.body) this.opener.focus({preventScroll:true});
  }
}
@Component({selector:"kit-sheet",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Icon,KitButton],template:modal})
export class Sheet extends Dialog { override side:Side="right"; override outside=true; }
@Component({selector:"kit-alert-dialog",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Icon,KitButton],template:modal})
export class AlertDialog extends Dialog { override readonly alert=true; }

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
