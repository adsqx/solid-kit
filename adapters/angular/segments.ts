import { ChangeDetectionStrategy, Component, Directive, EventEmitter, Input, Output, booleanAttribute } from "@angular/core";
import { hostElement, navigate, renderNow } from "./shared.js";

export type Segment<T extends string=string> = {value:T; label:string; tone?:"up"|"down"; disabled?:boolean};
@Directive({host:{class:"kit-segments",role:"group","[attr.aria-label]":"label","[attr.data-fill]":"fill || null",
  "[attr.data-look]":"look","[attr.data-even]":"even || null","[attr.data-columns]":"columns","[style.--columns]":"columns","(keydown)":"key($event)"}})
abstract class Buttons<T extends string> {
  private readonly host=hostElement();
  @Input({required:true}) options:readonly Segment<T>[]=[];
  @Input({required:true}) label!:string;
  @Input() name?:string;
  @Input() columns?:number;
  /** When they need more than one row, the rows are about the same length: no button is left alone in the last one. */
  @Input({transform:booleanAttribute}) even=false;
  @Input() look:"pills"|"track"="pills";
  @Input({transform:booleanAttribute}) fill=false;
  @Input({transform:booleanAttribute}) disabled=false;
  key(event:KeyboardEvent) { navigate(event,Array.from(this.host.querySelectorAll<HTMLButtonElement>(":scope > button:enabled"))); }
}
const buttons=`@for (o of options; track o.value) {
  <button type="button" [attr.data-tone]="o.tone" [disabled]="disabled || !!o.disabled" [attr.aria-pressed]="on(o.value)"
    (click)="choose(o.value)">{{o.label}}</button>
  @if (name && on(o.value)) {<input type="hidden" [name]="name" [value]="o.value" [disabled]="disabled">}
}`;
@Component({selector:"kit-segments,[kitSegments]",changeDetection:ChangeDetectionStrategy.OnPush,template:buttons})
export class Segments<T extends string> extends Buttons<T> {
  @Input() value?:T;
  @Output() readonly valueChange=new EventEmitter<T>();
  on(value:T) { return this.value===value; }
  choose(value:T) { this.valueChange.emit(value); }
}
@Component({selector:"kit-toggle-group",changeDetection:ChangeDetectionStrategy.OnPush,template:buttons})
export class ToggleGroup<T extends string> extends Buttons<T> {
  @Input() value:readonly T[]=[];
  @Output() readonly valueChange=new EventEmitter<T[]>();
  on(value:T) { return this.value.includes(value); }
  private readonly fresh=renderNow();
  choose(value:T) { this.fresh(); this.valueChange.emit(this.on(value) ? this.value.filter(v=>v!==value) : [...this.value,value]); }
}
