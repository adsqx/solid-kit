import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, Directive, ElementRef, EventEmitter, Input, Output, ViewChild, afterNextRender, booleanAttribute, inject } from "@angular/core";
import { BackIcon, Icon, NextIcon } from "./icons.js";
import { Sheet } from "./overlays.js";
import { KitButton, KitLink } from "./primitives.js";
import { clamp, hostElement, navigate, rtl, uid } from "./shared.js";

@Directive({selector:"kit-tabs,[kitTabs]",host:{class:"kit-tabs","[attr.data-orientation]":"orientation"}})
export class Tabs {
  readonly id=uid();
  @Input() value?:string;
  @Input() defaultValue?:string;
  @Input() orientation:"horizontal"|"vertical"="horizontal";
  @Input() activationMode:"automatic"|"manual"="automatic";
  @Input({transform:booleanAttribute}) loop=true;
  @Output() readonly valueChange=new EventEmitter<string>();
  focused?:string;
  get current() { return this.value ?? this.defaultValue; }
  choose(value:string) {
    if (this.current===value) return;
    if (this.value===undefined) this.defaultValue=value;
    this.valueChange.emit(value);
  }
  tab(value:string) { return this.id+"-tab-"+encodeURIComponent(value); }
  panel(value:string) { return this.id+"-panel-"+encodeURIComponent(value); }
}
@Directive({selector:"kit-tabs-list,[kitTabsList]",host:{class:"kit-tabs-list",role:"tablist","[attr.aria-orientation]":"tabs.orientation",
  "(keydown)":"key($event)","(focusout)":"leave($event)"}})
export class TabsList {
  readonly tabs=inject(Tabs);
  private readonly host=hostElement();
  key(event:KeyboardEvent) {
    const buttons=Array.from(this.host.querySelectorAll<HTMLButtonElement>('button[role=tab]:enabled'))
      .filter(el=>el.closest("[role=tablist]")===this.host);
    navigate(event,buttons,this.tabs.orientation==="vertical",this.tabs.loop);
  }
  leave(event:FocusEvent) { if (!this.host.contains(event.relatedTarget as Node)) this.tabs.focused=undefined; }
}
@Directive({selector:"button[kitTabsTrigger]",host:{class:"kit-tabs-trigger",type:"button",role:"tab",
  "[id]":"tabs.tab(value)","[attr.aria-controls]":"tabs.panel(value)","[attr.aria-selected]":"tabs.current===value",
  "[tabIndex]":"(tabs.focused ?? tabs.current)===value ? 0 : -1","(focus)":"focus()","(click)":"tabs.choose(value)"}})
export class TabsTrigger {
  readonly tabs=inject(Tabs);
  private readonly host=hostElement<HTMLButtonElement>();
  @Input({required:true}) value!:string;
  ngOnInit() { if (this.tabs.current===undefined && !this.host.disabled) this.tabs.defaultValue=this.value; }
  focus() { this.tabs.focused=this.value; if (this.tabs.activationMode==="automatic") this.tabs.choose(this.value); }
}
@Directive({selector:"kit-tabs-panel,[kitTabsPanel]",host:{class:"kit-tabs-panel",role:"tabpanel",tabindex:"0",
  "[id]":"tabs.panel(value)","[attr.aria-labelledby]":"tabs.tab(value)","[hidden]":"tabs.current!==value"}})
export class TabsPanel {
  readonly tabs=inject(Tabs);
  @Input({required:true}) value!:string;
}

@Directive({selector:"[kitSeparator],kit-separator",host:{class:"kit-separator",role:"separator","[attr.aria-orientation]":"vertical ? 'vertical' : null"}})
export class Separator { @Input({transform:booleanAttribute}) vertical=false; }
@Directive({selector:"[kitButtonGroup],kit-button-group",host:{class:"kit-group",role:"group","[attr.aria-label]":"label","[attr.data-vertical]":"vertical || null"}})
export class ButtonGroup { @Input() label?:string; @Input({transform:booleanAttribute}) vertical=false; }
@Directive({selector:"[kitScrollArea],kit-scroll-area",host:{class:"kit-scroll",role:"region",tabindex:"0","[attr.aria-label]":"label"}})
export class ScrollArea { @Input({required:true}) label!:string; }
@Directive({selector:"[kitAspectRatio],kit-aspect-ratio",host:{class:"kit-ratio","[style.aspect-ratio]":"ratio"}})
export class AspectRatio { @Input({required:true}) ratio!:number; }
@Directive({selector:"[kitProse],kit-prose",host:{class:"kit-prose"}})
export class Prose {}

@Component({selector:"kit-split",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-split","[style.--at]":"value+'%'","[attr.data-vertical]":"vertical || null"},
  template:`<div><ng-content select="[kitFirst]"/></div>
    <div role="separator" tabindex="0" class="kit-split-bar" [attr.aria-label]="label" [attr.aria-orientation]="vertical ? 'horizontal' : 'vertical'"
      [attr.aria-valuenow]="value" [attr.aria-valuemin]="min" [attr.aria-valuemax]="max"
      (pointerdown)="drag($event)" (pointermove)="drag($event)" (keydown)="key($event)"></div>
    <div><ng-content/></div>`})
export class Split {
  private readonly host=hostElement();
  @Input({required:true}) label!:string;
  @Input() value=50;
  @Input() min=10;
  @Input() max=90;
  @Input({transform:booleanAttribute}) vertical=false;
  @Output() readonly valueChange=new EventEmitter<number>();
  private set(n:number) {
    const value=Math.round(clamp(n,this.min,this.max)*10)/10;
    if (value===this.value) return;
    if (!this.valueChange.observed) this.value=value;
    this.valueChange.emit(value);
  }
  drag(event:PointerEvent) {
    const bar=event.currentTarget as HTMLElement;
    if (event.type==="pointerdown") {
      event.preventDefault(); bar.focus(); bar.setPointerCapture(event.pointerId); return;
    }
    if (!bar.hasPointerCapture(event.pointerId)) return;
    const rect=this.host.getBoundingClientRect();
    const p=this.vertical ? (event.clientY-rect.top)/rect.height : (event.clientX-rect.left)/rect.width;
    this.set((!this.vertical && rtl(this.host) ? 1-p : p)*100);
  }
  key(event:KeyboardEvent) {
    const dir=rtl(this.host) ? -5 : 5;
    const n={ArrowLeft:-dir,ArrowRight:dir,ArrowUp:-5,ArrowDown:5,Home:-100,End:100}[event.key];
    if (n) { event.preventDefault(); this.set(this.value+n); }
  }
}

@Component({selector:"kit-carousel",changeDetection:ChangeDetectionStrategy.OnPush,imports:[KitButton,Icon],
  host:{class:"kit-carousel",role:"region","aria-roledescription":"carousel","[attr.aria-label]":"label"},
  template:`<div class="kit-carousel-track" #track role="group" tabindex="0" [attr.aria-label]="label" (scroll)="look()"><ng-content/></div>
    <button kitButton look="icon" class="kit-carousel-back" [disabled]="first" [attr.aria-label]="backLabel" (click)="move(-1)"><svg [kitIcon]="backGlyph"/></button>
    <button kitButton look="icon" class="kit-carousel-next" [disabled]="last" [attr.aria-label]="nextLabel" (click)="move(1)"><svg [kitIcon]="nextGlyph"/></button>`})
export class Carousel {
  readonly backGlyph=BackIcon;
  readonly nextGlyph=NextIcon;
  @Input({required:true}) label!:string;
  @Input() backLabel="Previous";
  @Input() nextLabel="Next";
  @Output() readonly indexChange=new EventEmitter<number>();
  @ViewChild("track") private track!:ElementRef<HTMLElement>;
  private readonly ref=inject(ChangeDetectorRef);
  first=true;
  last=false;
  index=0;
  constructor() {
    const destroy=inject(DestroyRef);
    afterNextRender(()=>{
      const track=this.track.nativeElement;
      const name=()=>{
        Array.from(track.children).forEach((el,i,items)=>{
          if (el.hasAttribute("role") && !el.hasAttribute("data-kit-slide")) return;
          el.setAttribute("role","group"); el.setAttribute("data-kit-slide","");
          el.setAttribute("aria-roledescription","slide"); el.setAttribute("aria-label",i+1+" / "+items.length);
        });
        this.look();
      };
      const size=new ResizeObserver(()=>this.look()), mutation=new MutationObserver(name);
      size.observe(track); mutation.observe(track,{childList:true}); name();
      destroy.onDestroy(()=>{size.disconnect();mutation.disconnect();});
    });
  }
  look() {
    const track=this.track.nativeElement, rect=track.getBoundingClientRect(), left=Math.abs(track.scrollLeft), isRtl=rtl(track);
    this.first=left<2; this.last=left>=track.scrollWidth-track.clientWidth-2;
    let distance=Infinity,index=0;
    Array.from(track.children).forEach((child,i)=>{
      const box=child.getBoundingClientRect(), d=Math.abs(isRtl ? box.right-rect.right : box.left-rect.left);
      if (d<distance) {distance=d;index=i;}
    });
    if (this.index!==index) this.indexChange.emit(this.index=index);
    this.ref.markForCheck();
  }
  move(step:number) {
    this.track.nativeElement.children[this.index+step]?.scrollIntoView({
      behavior:matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth",inline:"start",block:"nearest"
    });
  }
}

@Directive({selector:"nav[kitNavMenu]",host:{class:"kit-nav","[attr.aria-label]":"label"}})
export class NavMenu { @Input({required:true}) label!:string; }
@Component({selector:"button[kitNavItem],a[kitNavItem]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-nav-item kit-choice-item","[attr.aria-current]":"active ? 'page' : null","[attr.type]":"button ? 'button' : null"},
  template:`<span class="kit-nav-icon" aria-hidden="true"><ng-content select="[kitLead]"/></span><span><ng-content/></span>@if (note) {<small>{{note}}</small>}`})
export class NavItem {
  readonly button=hostElement().localName==="button";
  @Input({transform:booleanAttribute}) active=false;
  @Input() note?:string;
}
@Component({selector:"kit-nav-group",changeDetection:ChangeDetectionStrategy.OnPush,host:{"[attr.title]":"null",role:"group",class:"kit-nav-group"},
  template:`@if (title) {<div class="kit-choice-label">{{title}}</div>}<ng-content/>`})
export class NavGroup { @Input() title?:string; }
@Component({selector:"kit-breadcrumb,nav[kitBreadcrumb]",changeDetection:ChangeDetectionStrategy.OnPush,imports:[KitLink],
  host:{class:"kit-crumbs",role:"navigation","[attr.aria-label]":"label"},
  template:`<ol>@for (item of items; track $index) {
    <li>@if (item.href && !$last) {<a kitLink [href]="item.href">{{item.label}}</a>}
        @else {<span [attr.aria-current]="$last ? 'page' : null">{{item.label}}</span>}</li>
  }</ol>`})
export class Breadcrumb {
  @Input() label="Breadcrumb";
  @Input({required:true}) items:readonly {label:string;href?:string}[]=[];
}

export function createMedia(query:string,changed:(matches:boolean)=>void) {
  const match=matchMedia(query), read=()=>changed(match.matches);
  match.addEventListener("change",read); read();
  return ()=>match.removeEventListener("change",read);
}
@Component({selector:"kit-sidebar",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Sheet,NgTemplateOutlet],
  template:`<ng-template #body>
    <nav class="kit-sidebar" [attr.aria-label]="label" [attr.data-slim]="!small && slim || null" [attr.data-sheet]="small || null">
      @if (!small) {<div class="kit-sidebar-head">{{header}}<ng-content select="[kitHeader]"/></div>}
      <div class="kit-sidebar-body"><ng-content/></div><div class="kit-sidebar-foot"><ng-content select="[kitFooter]"/></div>
    </nav>
  </ng-template>
  @if (small) {<kit-sheet side="left" [open]="open" [title]="header ?? label" (openChange)="openChange.emit($event)">
    <ng-container [ngTemplateOutlet]="body"/></kit-sheet>}
  @else {<ng-container [ngTemplateOutlet]="body"/>}`})
export class Sidebar {
  @Input({required:true}) label!:string;
  @Input() header?:string;
  @Input() narrow="(max-width:760px)";
  @Input({transform:booleanAttribute}) slim=false;
  @Input({transform:booleanAttribute}) open=false;
  @Output() readonly openChange=new EventEmitter<boolean>();
  small=false;
  constructor() {
    const ref=inject(ChangeDetectorRef), destroy=inject(DestroyRef);
    afterNextRender(()=>destroy.onDestroy(createMedia(this.narrow,small=>{this.small=small;ref.markForCheck();})));
  }
}
