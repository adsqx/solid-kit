import { ChangeDetectionStrategy, Component, EventEmitter, Injector, Input, Output, afterNextRender, booleanAttribute, inject, numberAttribute } from "@angular/core";
import { clamp, hostElement, uid } from "./shared.js";

@Component({selector:"kit-slider,label[kitSlider]",changeDetection:ChangeDetectionStrategy.OnPush,host:{class:"kit-slider"},
  template:`<span>{{label}}</span><output aria-hidden="true">{{text ?? value}}</output>
    <input #control type="range" [attr.aria-label]="label" [attr.name]="name" [attr.aria-valuetext]="text"
      [min]="min" [max]="max" [step]="step" [value]="value" [disabled]="disabled" [style.--at]="at"
      (input)="valueChange.emit(control.valueAsNumber)">`})
export class Slider {
  @Input({required:true}) label!:string;
  @Input() name?:string;
  @Input() text?:string;
  @Input({transform:numberAttribute}) value=0;
  @Input({transform:numberAttribute}) min=0;
  @Input({transform:numberAttribute}) max=100;
  @Input({transform:numberAttribute}) step=1;
  @Input({transform:booleanAttribute}) disabled=false;
  @Output() readonly valueChange=new EventEmitter<number>();
  get at() { return (this.max>this.min ? clamp((this.value-this.min)/(this.max-this.min)*100) : 0)+"%"; }
}

const choice=`<label class="kit-option"><input #box type="checkbox" [class]="switchRole ? 'kit-switch' : 'kit-check'"
    [attr.role]="switchRole ? 'switch' : null" [attr.aria-label]="label" [attr.aria-describedby]="hint ? id : null"
    [attr.name]="name" [value]="value" [checked]="checked" [indeterminate]="indeterminate" [disabled]="disabled"
    [required]="required" (change)="change(box)">
    <span><ng-content/>@if (hint) {<small [id]="id">{{hint}}</small>}</span>
  </label>`;
@Component({selector:"kit-checkbox",changeDetection:ChangeDetectionStrategy.OnPush,template:choice})
export class Checkbox {
  readonly id=uid();
  readonly switchRole:boolean=false;
  @Input() label?:string;
  @Input() hint?:string;
  @Input() name?:string;
  @Input() value="on";
  @Input({transform:booleanAttribute}) checked=false;
  @Input({transform:booleanAttribute}) indeterminate=false;
  @Input({transform:booleanAttribute}) required=false;
  @Input({transform:booleanAttribute}) disabled=false;
  @Output() readonly checkedChange=new EventEmitter<boolean>();
  private readonly injector=inject(Injector);
  change(input:HTMLInputElement) {
    this.checkedChange.emit(input.checked);
    // The owner's new value arrives with the next render. Only then is it known whether the change was taken.
    afterNextRender(()=>{ input.checked=this.checked; input.indeterminate=this.indeterminate; },{injector:this.injector});
  }
}
@Component({selector:"kit-switch",changeDetection:ChangeDetectionStrategy.OnPush,template:choice})
export class Switch extends Checkbox { override readonly switchRole=true; }

export type RadioOption<T extends string=string> = {value:T; label:string; hint?:string; disabled?:boolean};
@Component({selector:"kit-radio-group",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-radios",role:"radiogroup","[attr.aria-label]":"label","[attr.aria-required]":"required"},
  template:`@for (o of options; track o.value) {
    <label class="kit-option"><input class="kit-check" type="radio" [name]="name" [value]="o.value"
      [disabled]="disabled || !!o.disabled" [required]="required" [checked]="value===o.value" (change)="choose(o.value)">
      <span>{{o.label}}@if (o.hint) {<small>{{o.hint}}</small>}</span></label>
  }`})
export class RadioGroup<T extends string> {
  private readonly host=hostElement();
  private readonly injector=inject(Injector);
  @Input({required:true}) label!:string;
  @Input({required:true}) options:readonly RadioOption<T>[]=[];
  @Input() name=uid();
  @Input() value?:T;
  @Input({transform:booleanAttribute}) disabled=false;
  @Input({transform:booleanAttribute}) required=false;
  @Output() readonly valueChange=new EventEmitter<T>();
  choose(next:T) {
    this.valueChange.emit(next);
    afterNextRender(()=>{ for (const radio of this.host.querySelectorAll("input")) radio.checked=radio.value===this.value; },{injector:this.injector});
  }
}
