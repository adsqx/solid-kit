import { ChangeDetectionStrategy, Component, Directive, ElementRef, EventEmitter, Input, Output, ViewChild } from "@angular/core";
import { KitButton, type ButtonLook } from "./primitives.js";
import { hostElement, uid } from "./shared.js";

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
