import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, EventEmitter, Input, NgZone, Output, PLATFORM_ID, TemplateRef, booleanAttribute, inject } from "@angular/core";
import { NgTemplateOutlet, isPlatformBrowser } from "@angular/common";
import { allSources, begun, duration, opens, safeLink, shown, summary, traceTitle, word, type StepState, type TraceItem, type TraceLabels, traceWords } from "../../src/trace-model.js";
import { CodeBlock } from "./chat.js";
import { CheckIcon, CloseIcon, Icon } from "./icons.js";
import { Fold } from "./fold.js";
import { KitButton, Spinner } from "./primitives.js";
import { renderNow } from "./shared.js";

export type { StepState, TraceItem, TraceKind, TraceLabels, TraceStatus } from "../../src/trace-model.js";

export function optionalFlag(value:boolean|string|null|undefined):boolean|undefined { return value==null ? undefined : booleanAttribute(value); }

/** Folding and the clock, the same for a trace and for one step. */
abstract class Timed {
  private readonly changes=inject(ChangeDetectorRef);
  private readonly zone=inject(NgZone);
  private readonly browser=isPlatformBrowser(inject(PLATFORM_ID));
  private timer?:ReturnType<typeof setInterval>;
  private now?:number;
  /** What the reader chose by folding or unfolding. */
  private mine?:boolean;
  protected given?:boolean;
  protected wanted?:boolean;
  protected from?:number;
  protected to?:number;
  protected running=false;
  get isOpen() { return this.given ?? this.mine ?? this.wanted ?? false; }
  get time() {
    const to=this.to ?? this.now;
    return this.from===undefined || to===undefined ? undefined : duration(to-this.from,this.to===undefined);
  }
  toggled(event:Event) {
    const details=event.target as HTMLDetailsElement;
    if (event.target===event.currentTarget && this.wanted!==undefined && details.open!==this.isOpen) this.mine=details.open;
  }
  protected clock() {
    const counting=this.browser && this.running && this.from!==undefined && this.to===undefined;
    if (!counting) { clearInterval(this.timer); this.timer=undefined; this.now=undefined; return; }
    if (this.timer!==undefined) return;
    this.now=Date.now();
    this.zone.runOutsideAngular(()=>this.timer=setInterval(()=>{ this.now=Date.now(); this.changes.markForCheck(); },1000));
  }
  constructor() { inject(DestroyRef).onDestroy(()=>clearInterval(this.timer)); }
}

const traceMark=`<span class="kit-trace-mark" [attr.data-state]="state" role="img" [attr.aria-label]="word(state)">
  @switch (state) {
    @case ("running") {<span kitSpinner></span>}
    @case ("done") {<svg [kitIcon]="check"/>}
    @case ("failed") {<svg [kitIcon]="cross"/>}
    @case ("error") {<svg [kitIcon]="cross"/>}
    @default {<span class="kit-dot" [attr.data-status]="state==='approval' ? 'busy' : 'offline'"></span>}
  }
</span>`;

@Component({selector:"li[kitTraceStep]",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Fold,CodeBlock,Icon,Spinner,KitButton,NgTemplateOutlet],
  host:{"[attr.title]":"null",class:"kit-step","[attr.data-state]":"state","[attr.data-kind]":"item?.kind","[attr.aria-busy]":"state==='running' || null"},
  template:`@if (folds) {
    <details kitFold [open]="isOpen" (toggle)="toggled($event)"><span kitTitle>${traceMark}{{title}}</span>
      @if (note || time) {<small kitBadge aria-live="off">{{note || time}}</small>}
      @if (item?.detail && owner?.detailTemplate; as custom) {
        <div class="kit-trace-text" [attr.data-tone]="failed ? 'down' : null"><ng-container [ngTemplateOutlet]="custom" [ngTemplateOutletContext]="{$implicit:item}"/></div>
      } @else if (detail) {<div class="kit-trace-text" [attr.data-tone]="failed ? 'down' : null">{{detail}}</div>}
      @if (href) {<a class="kit-trace-link" [href]="href" target="_blank" rel="noopener noreferrer">{{href}}</a>}
      @if (input!=null) {<figure kitCodeBlock [title]="inputLabel ?? word('input')" [text]="input"></figure>}
      @if (output!=null) {<figure kitCodeBlock [title]="outputLabel ?? word('output')" [text]="output"></figure>}
      @if (asks) {<div class="kit-trace-approve"><button kitButton look="solid" (click)="answer(true)">{{word('approve')}}</button><button kitButton (click)="answer(false)">{{word('deny')}}</button></div>}
      @if (sources.length) {
        <ul class="kit-trace-sources">@for (source of sources; track source.id) {<li>@if (link(source.url); as url) {<a [href]="url" target="_blank" rel="noopener noreferrer">{{source.title}}</a>} @else {<span>{{source.title}}</span>}</li>}</ul>
      } @else if (nested.length) {<ol>@for (child of nested; track child.id) {<li kitTraceStep [item]="child"></li>}</ol>}
      <ng-content/>
    </details>
  } @else {<div class="kit-step-line"><span class="kit-title">
    ${traceMark}
    @if (href) {<a [href]="href">{{title}}</a>} @else { {{title}} }
  </span>@if (note || time) {<small aria-live="off">{{note || time}}</small>}</div>}`})
export class TraceStep extends Timed {
  private readonly fresh=renderNow();
  readonly check=CheckIcon;
  readonly cross=CloseIcon;
  readonly link=safeLink;
  readonly owner:Trace|null=inject(Trace,{optional:true});
  /** A plain step; it fills the inputs below. */
  @Input() item?:TraceItem;
  @Input() title="";
  @Input() note?:string;
  @Input() href?:string;
  @Input() input?:string;
  @Input() output?:string;
  @Input() inputLabel?:string;
  @Input() outputLabel?:string;
  @Input() detail?:string;
  @Input() startedAt?:number;
  @Input() endedAt?:number;
  /** Milliseconds of that time spent in waiting for the reader. */
  @Input() waited?:number;
  @Input() state:StepState="done";
  @Input() labels?:TraceLabels;
  @Input({transform:optionalFlag}) open?:boolean;
  @Input({transform:optionalFlag}) autoOpen?:boolean;
  @Input({transform:booleanAttribute}) expandable=false;
  /** With the state "approval": listening to it shows the buttons. */
  @Output() readonly decide=new EventEmitter<boolean>();
  sources:readonly TraceItem[]=[];
  nested:readonly TraceItem[]=[];
  get failed() { return this.state==="error" || this.state==="failed"; }
  get asks() { return this.state==="approval" && (this.decide.observed || !!this.item && !!this.owner?.approve.observed); }
  get folds() { return this.input!=null || this.output!=null || !!this.detail || this.expandable || this.asks || !!this.item?.children?.length; }
  word(key:keyof typeof traceWords) { return word(this.labels ?? this.owner?.labels,key); }
  answer(approved:boolean) {
    this.fresh();
    if (this.state!=="approval") return;
    this.decide.emit(approved);
    if (this.item) this.owner?.approve.emit({id:this.item.id,approved});
  }
  ngOnChanges() {
    const item=this.item;
    if (item) {
      const all=allSources(item);
      this.title=item.title; this.state=item.status; this.startedAt=item.startedAt; this.endedAt=item.endedAt; this.waited=item.waited;
      this.input=shown(item.input); this.output=shown(item.output); this.detail=item.detail; this.href=safeLink(item.url);
      this.sources=all ? item.children! : []; this.nested=all ? [] : item.children ?? [];
      this.note=all ? word(this.owner?.labels,"sources",item.children!.length) : undefined;
    }
    this.given=this.open;
    this.wanted=item ? opens(item) : this.autoOpen;
    this.from=begun(this); this.to=this.endedAt; this.running=this.state==="running";
    this.clock();
  }
}

@Component({selector:"kit-trace",changeDetection:ChangeDetectionStrategy.OnPush,host:{"[attr.title]":"null"},imports:[Fold,Icon,Spinner,TraceStep],
  template:`<details kitFold class="kit-trace" [open]="isOpen" (toggle)="toggled($event)">
    <span kitTitle>@if (state ?? data?.state; as state) {${traceMark}}@if (steps) {<span class="kit-trace-now" aria-live="polite">{{words}}</span>} @else { {{words}} }</span>
    @if (note || time) {<small kitBadge aria-live="off">{{note || time}}</small>}
    <ol>@for (item of steps; track item.id) {<li kitTraceStep [item]="item"></li>}<ng-content/></ol>
  </details>`})
export class Trace extends Timed {
  readonly check=CheckIcon;
  readonly cross=CloseIcon;
  /** With `steps` it says what happens now when not given. */
  @Input() title?:string;
  @Input() note?:string;
  @Input() state?:StepState;
  @Input() steps?:readonly TraceItem[];
  @Input() labels?:TraceLabels;
  @Input() detailTemplate?:TemplateRef<{$implicit:TraceItem}>;
  @Input({transform:optionalFlag}) open?:boolean;
  @Output() readonly approve=new EventEmitter<{id:string;approved:boolean}>();
  data?:ReturnType<typeof summary>;
  words="";
  word(state:StepState) { return word(this.labels,state); }
  ngOnChanges() {
    const data=this.data=this.steps && summary(this.steps);
    this.words=this.title ?? (data ? traceTitle(data,this.steps!.length,this.labels) : "");
    this.given=this.open;
    this.wanted=data && (data.state==="running" || data.state==="approval");
    this.from=data?.reasoning && !data.current ? undefined : data?.start;
    this.to=data?.end;
    this.running=data?.state==="running";
    this.clock();
  }
}
