import { ChangeDetectionStrategy, Component, Directive, ElementRef, EventEmitter, Input, Output, ViewChild, booleanAttribute, inject } from "@angular/core";
import { Popup } from "./popup.js";
import { Icon, NextIcon } from "./icons.js";
import type { ButtonLook } from "./primitives.js";
import { hostElement, navigate, rtl, uid, renderNow } from "./shared.js";

@Directive({selector:"[kitMenuLabel]",host:{class:"kit-choice-label"}})
export class MenuLabel {}
@Directive({selector:"[kitMenuLine]",host:{class:"kit-choice-line",role:"separator"}})
export class MenuLine {}
@Directive({selector:"[kitMenuGroup]",host:{role:"group","[attr.aria-label]":"label"}})
export class MenuGroup { @Input() label?:string; }
@Directive({selector:"[kitMenubar],kit-menubar",host:{class:"kit-menubar",role:"menubar","(keydown)":"key($event)","(pointerover)":"over($event)"}})
export class Menubar {
  private readonly host=hostElement();
  private triggers() { return Array.from(this.host.querySelectorAll<HTMLButtonElement>(":scope > kit-action-menu > button:enabled")); }
  private open() { return this.triggers().find(item=>item.getAttribute("aria-expanded")==="true"); }
  key(event:KeyboardEvent) {
    const all=this.triggers();
    if (!(event.target as Element).closest("[role=menu]")) { navigate(event,all,false); return; }
    // Left and right inside an open menu hand over to the neighbour.
    const step=event.key==="ArrowRight" ? 1 : event.key==="ArrowLeft" ? -1 : 0, shown=this.open();
    if (!step || !shown || event.defaultPrevented) return;
    event.preventDefault();
    const next=all[(all.indexOf(shown)+step*(rtl(this.host) ? -1 : 1)+all.length)%all.length];
    next?.focus(); next?.click();
  }
  /** While one menu is open, the pointer opens the next. */
  over(event:PointerEvent) {
    if (event.pointerType!=="mouse") return;
    const trigger=(event.target as Element).closest<HTMLButtonElement>(".kit-menu-trigger"), shown=this.open();
    if (trigger && shown && trigger!==shown && this.triggers().includes(trigger)) { trigger.focus({preventScroll:true}); trigger.click(); }
  }
}

export type MenuAction={id:string; label:string; keys?:string; disabled?:boolean; tone?:"up"|"down"; onSelect?:()=>void;
  /** At the end of the row: a shortcut, a count. */ note?:string; /** A line above this one. */ line?:boolean; /** Opens another menu. */ items?:readonly MenuAction[]};
const menu=`@if (context) {
    <span #button class="kit-context" tabindex="0" aria-haspopup="menu" [attr.aria-expanded]="shown"
      (contextmenu)="contextOpen($event)" (keydown.shift.f10)="open()" (pointerdown)="press($event)" (pointermove)="drift($event)"
      (pointerup)="lift()" (pointercancel)="lift()"><ng-content select="[kitTarget]"/></span>
  } @else {
    <button #button type="button" class="kit-menu-trigger" [class.kit-choice-item]="sub" [class.kit-button]="!sub"
      [attr.data-look]="triggerLook ?? (bar ? 'quiet' : 'soft')" [attr.aria-label]="triggerLook==='icon' ? label : null" [attr.role]="sub || bar ? 'menuitem' : null" [attr.tabindex]="sub ? -1 : null" [attr.popovertarget]="id"
      aria-haspopup="menu" [attr.aria-expanded]="shown" [attr.aria-controls]="id" (keydown)="triggerKey($event)">@if (sub) {<span>{{label}}</span><small><svg [kitIcon]="nextGlyph"/></small>} @else if (triggerLook!=='icon') {{{label}}}<ng-content select="[kitTrigger]"/></button>
  }
  <div #panel [id]="id" [kitPopup]="anchor" [anchorAt]="point" [side]="sub ? 'right' : 'bottom'" [gap]="context || sub ? 2 : 6" [attr.popover]="context ? 'manual' : 'auto'" (visibleChange)="sync($event)"
    role="menu" class="kit-action-menu kit-card kit-popover-panel kit-choice-popup" data-tone="raised" [attr.aria-label]="label"
    (keydown)="key($event)">
    @for (item of items; track item.id) {
      @if (item.line) {<hr class="kit-choice-line">}
      @if (item.items) {<kit-sub-menu [label]="item.label" [items]="item.items" [attr.inert]="item.disabled ? '' : null" (picked)="picked.emit($event)"/>}
      @else {<button type="button" class="kit-choice-item" role="menuitem" tabindex="-1" [disabled]="!!item.disabled"
        [attr.data-tone]="item.tone" (click)="pick(item)"><span>{{item.label}}</span>@if (item.note ?? item.keys; as note) {<small>{{note}}</small>}</button>}
    }
    <ng-content/>
  </div>`;
@Component({selector:"kit-action-menu,kit-sub-menu,kit-context-menu",changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[Popup,Icon],host:{class:"kit-choice-root","(pointerenter)":"hover($event,true)","(pointerleave)":"hover($event,false)"},template:menu})
export class ActionMenu {
  readonly id=uid();
  readonly anchor=hostElement();
  readonly bar=inject(Menubar,{optional:true});
  readonly parent:ActionMenu|null=inject(ActionMenu,{optional:true,skipSelf:true});
  readonly sub=this.anchor.localName==="kit-sub-menu";
  readonly context=this.anchor.localName==="kit-context-menu";
  @Input({required:true}) label!:string;
  /** "icon": the button shows only what is in `[kitTrigger]`, and `label` is its name for a reader. */
  @Input() triggerLook?:ButtonLook;
  @Input() items:readonly MenuAction[]=[];
  @Output() readonly picked=new EventEmitter<MenuAction>();
  @ViewChild("button") private button!:ElementRef<HTMLElement>;
  @ViewChild("panel") private panel!:ElementRef<HTMLElement>;
  readonly nextGlyph=NextIcon;
  shown=false;
  private last=false;
  private still=false;
  private typed="";
  private typedAt=0;
  private timer?:ReturnType<typeof setTimeout>;
  private at?:{x:number;y:number};
  private outside?:AbortController;
  readonly point=() => this.at ? {left:this.at.x,top:this.at.y,right:this.at.x,bottom:this.at.y,width:0,height:0} : undefined;
  private itemsInPanel() {
    const panel=this.panel.nativeElement;
    return Array.from(panel.querySelectorAll<HTMLButtonElement>('button[role^=menuitem]:enabled')).filter(el=>el.closest("[role=menu]")===panel);
  }
  open() { this.at=undefined; this.panel.nativeElement.showPopover(); }
  close(all=true) {
    this.panel.nativeElement.hidePopover();
    if (all && this.parent) this.parent.close(); else this.button.nativeElement.focus();
  }
  sync(open:boolean) {
    this.shown=open;
    if (open && !this.still) this.itemsInPanel().at(this.last ? -1 : 0)?.focus();
    this.last=this.still=false;
    // The menu of the right button is not closed by the browser: its own press would count as one outside.
    this.outside?.abort();
    if (open && this.context) {
      this.outside=new AbortController();
      const panel=this.panel.nativeElement;
      panel.ownerDocument.addEventListener("pointerdown",event=>{ if (!panel.contains(event.target as Node)) panel.hidePopover(); },{capture:true,signal:this.outside.signal});
    }
  }
  ngOnDestroy() { this.outside?.abort(); clearTimeout(this.timer); }
  private show(x:number,y:number) {
    const panel=this.panel.nativeElement;
    if (panel.matches(":popover-open")) panel.hidePopover();
    this.at={x,y};
    panel.showPopover();
  }
  /** A submenu opens beside its item under a resting mouse, and leaves the focus where it is. */
  hover(event:PointerEvent,enter:boolean) {
    if (!this.sub || event.pointerType!=="mouse") return;
    clearTimeout(this.timer);
    this.timer=setTimeout(()=>{
      const panel=this.panel.nativeElement;
      if (enter===panel.matches(":popover-open")) return;
      this.still=enter;
      if (enter) panel.showPopover(); else panel.hidePopover();
    },enter ? 90 : 220);
  }
  private from={x:0,y:0};
  private held=false;
  /** An iPhone has no contextmenu event for a long press, so a finger that rests is timed. */
  press(event:PointerEvent) {
    this.lift(); this.held=false;
    if (event.pointerType!=="touch" || !event.isPrimary) return;
    this.from={x:event.clientX,y:event.clientY};
    this.timer=setTimeout(()=>{
      this.held=true;
      this.show(this.from.x,this.from.y);
      // The click that ends this press is not meant for what is under the finger.
      const stop=new AbortController();
      this.anchor.addEventListener("click",click=>{ stop.abort(); click.preventDefault(); click.stopPropagation(); },{capture:true,signal:stop.signal});
      this.anchor.ownerDocument.addEventListener("pointerdown",()=>stop.abort(),{capture:true,signal:stop.signal});
    },550);
  }
  drift(event:PointerEvent) { if (Math.hypot(event.clientX-this.from.x,event.clientY-this.from.y)>10) this.lift(); }
  lift() { if (this.context) clearTimeout(this.timer); }
  pick(item:MenuAction) { this.close(); this.picked.emit(item); item.onSelect?.(); }
  contextOpen(event:MouseEvent) {
    event.preventDefault(); this.lift();
    if (!this.held) this.show(event.clientX,event.clientY);
  }
  triggerKey(event:KeyboardEvent) {
    if (this.sub ? event.key===(rtl(this.anchor) ? "ArrowLeft" : "ArrowRight") : ["ArrowDown","ArrowUp"].includes(event.key)) {
      event.preventDefault(); this.last=event.key==="ArrowUp"; this.open();
    }
  }
  key(event:KeyboardEvent) {
    if ((event.target as Element).closest("[role=menu]")!==this.panel.nativeElement) return;
    if (event.key==="Tab") { this.close(); return; }
    if (event.key==="Escape" || this.sub && event.key===(rtl(this.anchor) ? "ArrowRight" : "ArrowLeft")) {
      event.preventDefault(); event.stopPropagation(); this.close(false); return;
    }
    const items=this.itemsInPanel(), recent=!!this.typed && event.timeStamp-this.typedAt<600;
    if (event.key.length===1 && (event.key!==" " || recent) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const letter=event.key.toLocaleLowerCase();
      if (letter===" ") event.preventDefault();
      this.typed=recent ? this.typed+letter : letter; this.typedAt=event.timeStamp;
      // One letter again and again goes through the items that begin with it.
      const prefix=[...this.typed].every(one=>one===letter) ? letter : this.typed, at=items.indexOf(document.activeElement as HTMLButtonElement);
      const start=prefix.length===1 ? at+1 : Math.max(0,at);
      [...items.slice(start),...items.slice(0,start)].find(item=>item.textContent?.trim().toLocaleLowerCase().startsWith(prefix))?.focus();
    } else navigate(event,items,true);
  }
}
export { ActionMenu as ContextMenu, ActionMenu as SubMenu };

@Directive({selector:"button[kitMenuItem]",host:{class:"kit-choice-item",role:"menuitem",type:"button",tabindex:"-1","(click)":"select($event)"}})
export class MenuItem {
  private readonly menu=inject(ActionMenu);
  @Input({transform:booleanAttribute}) keepOpen=false;
  select(event:MouseEvent) { if (!this.keepOpen && !event.defaultPrevented) this.menu.close(); }
}
@Directive({selector:"button[kitMenuCheck]",host:{class:"kit-choice-item",role:"menuitemcheckbox",type:"button",tabindex:"-1",
  "[attr.aria-checked]":"checked","(click)":"toggle()"}})
export class MenuCheck {
  private readonly fresh=renderNow();
  @Input({transform:booleanAttribute}) checked=false;
  @Output() readonly checkedChange=new EventEmitter<boolean>();
  protected toggle() { this.fresh(); this.checkedChange.emit(!this.checked); }
}
