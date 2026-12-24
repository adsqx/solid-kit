import { ChangeDetectionStrategy, Component, Directive, ElementRef, EventEmitter, Input, Output, ViewChild, booleanAttribute, inject } from "@angular/core";
import { Popup } from "./overlays.js";
import { hostElement, navigate, rtl, uid } from "./shared.js";

@Directive({selector:"[kitMenuLabel]",host:{class:"kit-choice-label"}})
export class MenuLabel {}
@Directive({selector:"[kitMenuLine]",host:{class:"kit-choice-line",role:"separator"}})
export class MenuLine {}
@Directive({selector:"[kitMenuGroup]",host:{role:"group","[attr.aria-label]":"label"}})
export class MenuGroup { @Input() label?:string; }
@Directive({selector:"[kitMenubar],kit-menubar",host:{class:"kit-menubar",role:"menubar","(keydown)":"key($event)"}})
export class Menubar {
  private readonly host=hostElement();
  key(event:KeyboardEvent) {
    if (!(event.target as Element).closest("[role=menu]"))
      navigate(event,Array.from(this.host.querySelectorAll<HTMLButtonElement>(":scope > kit-action-menu > button:enabled")),false);
  }
}

export type MenuAction={id:string; label:string; keys?:string; disabled?:boolean; tone?:"up"|"down"; onSelect?:()=>void};
const menu=`@if (context) {
    <span #button class="kit-context" tabindex="0" aria-haspopup="menu" [attr.aria-expanded]="shown"
      (contextmenu)="contextOpen($event)" (keydown.shift.f10)="open()"><ng-content select="[kitTarget]"/></span>
  } @else {
    <button #button type="button" class="kit-menu-trigger" [class.kit-choice-item]="sub" [class.kit-button]="!sub"
      [attr.data-look]="bar ? 'quiet' : 'soft'" [attr.role]="sub || bar ? 'menuitem' : null" [attr.tabindex]="sub ? -1 : null" [attr.popovertarget]="id"
      aria-haspopup="menu" [attr.aria-expanded]="shown" [attr.aria-controls]="id" (keydown)="triggerKey($event)">{{label}}<ng-content select="[kitTrigger]"/></button>
  }
  <div #panel [id]="id" [kitPopup]="anchor" [side]="sub ? 'right' : 'bottom'" (visibleChange)="sync($event)"
    role="menu" class="kit-action-menu kit-card kit-popover-panel kit-choice-popup" data-tone="raised" [attr.aria-label]="label"
    (keydown)="key($event)">
    @for (item of items; track item.id) {
      <button type="button" class="kit-choice-item" role="menuitem" tabindex="-1" [disabled]="!!item.disabled"
        [attr.data-tone]="item.tone" (click)="pick(item)"><span>{{item.label}}</span>@if (item.keys) {<small>{{item.keys}}</small>}</button>
    }
    <ng-content/>
  </div>`;
@Component({selector:"kit-action-menu,kit-sub-menu,kit-context-menu",changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[Popup],host:{class:"kit-choice-root"},template:menu})
export class ActionMenu {
  readonly id=uid();
  readonly anchor=hostElement();
  readonly bar=inject(Menubar,{optional:true});
  readonly parent:ActionMenu|null=inject(ActionMenu,{optional:true,skipSelf:true});
  readonly sub=this.anchor.localName==="kit-sub-menu";
  readonly context=this.anchor.localName==="kit-context-menu";
  @Input({required:true}) label!:string;
  @Input() items:readonly MenuAction[]=[];
  @Output() readonly picked=new EventEmitter<MenuAction>();
  @ViewChild("button") private button!:ElementRef<HTMLElement>;
  @ViewChild("panel") private panel!:ElementRef<HTMLElement>;
  shown=false;
  private last=false;
  private itemsInPanel() {
    const panel=this.panel.nativeElement;
    return Array.from(panel.querySelectorAll<HTMLButtonElement>('button[role^=menuitem]:enabled')).filter(el=>el.closest("[role=menu]")===panel);
  }
  open() { this.panel.nativeElement.showPopover(); }
  close(all=true) {
    this.panel.nativeElement.hidePopover();
    if (all && this.parent) this.parent.close(); else this.button.nativeElement.focus();
  }
  sync(open:boolean) {
    this.shown=open;
    if (open) this.itemsInPanel().at(this.last ? -1 : 0)?.focus();
    this.last=false;
  }
  pick(item:MenuAction) { this.close(); this.picked.emit(item); item.onSelect?.(); }
  contextOpen(event:MouseEvent) { event.preventDefault(); this.open(); }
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
    const items=this.itemsInPanel();
    if (event.key.length===1 && event.key!==" " && !event.ctrlKey && !event.metaKey) {
      const match=items.find(item=>item.textContent?.trim().toLowerCase().startsWith(event.key.toLowerCase()));
      match?.focus();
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
  "[attr.aria-checked]":"checked","(click)":"checkedChange.emit(!checked)"}})
export class MenuCheck {
  @Input({transform:booleanAttribute}) checked=false;
  @Output() readonly checkedChange=new EventEmitter<boolean>();
}
