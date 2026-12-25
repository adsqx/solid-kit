import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, booleanAttribute, numberAttribute } from "@angular/core";
import { moveEnd, nearest, percent, valueAt, type Range } from "../../src/range-model.js";
import { hostElement } from "./shared.js";

@Component({selector:"kit-range-slider",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-range",role:"group","[attr.aria-label]":"label","[style.--kit-from]":"percent(current[0],min,max)+'%'","[style.--kit-to]":"percent(current[1],min,max)+'%'"},
  template:`<span>{{label}}</span><output>{{say(current[0])}} – {{say(current[1])}}</output>
    <div class="kit-range-line" (pointerdown)="press($event)" (pointermove)="drag($event)" (pointerup)="release()" (pointercancel)="held=undefined"><i></i>
      @for (end of ends; track end) {<input #control type="range" [attr.name]="name" [min]="min" [max]="max" [step]="step" [value]="current[end]" [disabled]="disabled"
        [attr.aria-label]="label+': '+(end ? highLabel : lowLabel)" [attr.aria-valuetext]="format ? format(current[end]) : null"
        (input)="move(end,control.valueAsNumber); control.value=''+current[end]" (change)="commit()">}
    </div>`})
export class RangeSlider {
  readonly ends=[0,1] as const;
  readonly percent=percent;
  private readonly host=hostElement();
  @Input({required:true}) label!:string;
  @Input({required:true}) value:Range=[0,100];
  @Input({transform:numberAttribute}) min=0;
  @Input({transform:numberAttribute}) max=100;
  @Input({transform:numberAttribute}) step=1;
  @Input({transform:booleanAttribute}) disabled=false;
  @Input() name?:string;
  /** A value in words: "20 €". */
  @Input() format?:(value:number)=>string;
  @Input() lowLabel="from";
  @Input() highLabel="to";
  @Output() readonly valueChange=new EventEmitter<[number,number]>();
  /** Once a change is over. */
  @Output() readonly valueCommit=new EventEmitter<[number,number]>();
  held?:0|1;
  // Events can come before the next render, so the newest value is kept here; a render brings back the owner's.
  private latest?:Range;
  get current() { return this.latest ?? this.value; }
  ngDoCheck() { this.latest=undefined; }
  say(value:number) { return this.format?.(value) ?? String(value); }
  move(end:0|1,to:number) {
    const next=moveEnd(this.current,end,to);
    if (next[0]===this.current[0] && next[1]===this.current[1]) return;
    this.latest=next; this.valueChange.emit(next);
  }
  commit() { this.valueCommit.emit([this.current[0],this.current[1]]); }
  private at(event:PointerEvent) {
    const line=event.currentTarget as HTMLElement;
    return valueAt(event.clientX,line.getBoundingClientRect(),this.min,this.max,this.step,getComputedStyle(line).direction==="rtl");
  }
  press(event:PointerEvent) {
    if (this.disabled || event.button || event.target instanceof HTMLInputElement) return;
    event.preventDefault(); (event.currentTarget as Element).setPointerCapture(event.pointerId);
    const to=this.at(event); this.held=nearest(this.current,to); this.move(this.held,to);
    this.host.querySelectorAll("input")[this.held]?.focus({preventScroll:true});
  }
  drag(event:PointerEvent) { if (this.held!==undefined) this.move(this.held,this.at(event)); }
  release() { if (this.held!==undefined) this.commit(); this.held=undefined; }
}
