import { ChangeDetectionStrategy, Component, Directive, EventEmitter, Injector, Input, Output, afterNextRender, booleanAttribute, inject, numberAttribute } from "@angular/core";
import { clamp, hostElement, navigate, uid } from "./shared.js";

@Directive({selector:"[kitInputGroup],kit-input-group",host:{class:"kit-field-box",role:"group"}})
export class InputGroup {}

@Directive()
export abstract class FieldState {
  @Input({required:true}) label!:string;
  @Input() controlId=uid();
  @Input() hint?:string;
  @Input() error?:string;
  @Input() describedBy?:string;
  @Input({transform:booleanAttribute}) bare=false;
  get description() {
    return [this.describedBy,this.hint && this.controlId+"-hint",this.error && this.controlId+"-error"].filter(Boolean).join(" ") || null;
  }
}

@Component({selector:"[kitField],kit-field,kit-form-field",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-field","[attr.data-bare]":"bare || null"},
  template:`<label class="kit-field-label" [htmlFor]="controlId">{{label}}</label>
    <div class="kit-field-box"><span class="kit-field-icon"><ng-content select="[kitPrefix]"/></span>
      <ng-content/><span class="kit-field-suffix"><ng-content select="[kitSuffix]"/></span></div>
    @if (hint) {<span class="kit-field-hint" [id]="controlId+'-hint'">{{hint}}</span>}
    @if (error) {<span class="kit-field-hint" role="alert" data-tone="down" [id]="controlId+'-error'">{{error}}</span>}`})
export class Field extends FieldState {}
export { Field as FormField };

@Directive()
abstract class NativeField extends FieldState {
  @Input() name?:string;
  @Input() placeholder="";
  @Input() autocomplete="";
  @Input() value="";
  @Input({transform:booleanAttribute}) disabled=false;
  @Input({transform:booleanAttribute}) required=false;
  @Output() readonly valueChange=new EventEmitter<string>();
}

const fieldStart=`<kit-field [label]="label" [controlId]="controlId" [hint]="hint" [error]="error" [bare]="bare">
  <ng-content select="[kitPrefix]"/>`;
const fieldEnd=`<ng-content select="[kitSuffix]"/></kit-field>`;
const attributes=`[id]="controlId" [attr.aria-describedby]="description" [attr.aria-invalid]="error ? true : null"
  [attr.name]="name" [value]="value" [required]="required" [disabled]="disabled"`;

@Component({selector:"kit-text-field",imports:[Field],changeDetection:ChangeDetectionStrategy.OnPush,
  template:fieldStart+`<input #control `+attributes+` [type]="type" [attr.placeholder]="placeholder || null" [attr.autocomplete]="autocomplete || null"
    [attr.min]="min" [attr.max]="max" [attr.step]="step" [attr.pattern]="pattern" [attr.maxlength]="maxlength" [attr.autofocus]="autofocus ? '' : null" [readOnly]="readonly"
    (input)="valueChange.emit(control.value)">`+fieldEnd})
export class TextField extends NativeField {
  @Input() type:"text" | "search" | "email" | "tel" | "url" | "password" | "number" | "date" | "time" | "datetime-local" | "month" = "text";
  @Input() min?:string|number;
  @Input() max?:string|number;
  @Input() step?:string|number;
  @Input() pattern?:string;
  @Input() maxlength?:string|number;
  /** Takes the focus when a Dialog or a Drawer opens. */
  @Input({transform:booleanAttribute}) autofocus=false;
  @Input({transform:booleanAttribute}) readonly=false;
}

@Component({selector:"kit-text-area-field",imports:[Field],changeDetection:ChangeDetectionStrategy.OnPush,
  template:fieldStart+`<textarea #control `+attributes+` [rows]="rows" [attr.placeholder]="placeholder || null" [attr.autocomplete]="autocomplete || null"
    [attr.data-grow]="grow || null" [attr.maxlength]="maxlength" [attr.autofocus]="autofocus ? '' : null" (input)="valueChange.emit(control.value)"></textarea>`+fieldEnd})
export class TextAreaField extends NativeField {
  @Input({transform:booleanAttribute}) grow=false;
  @Input({transform:numberAttribute}) rows=3;
  @Input() maxlength?:string|number;
  @Input({transform:booleanAttribute}) autofocus=false;
}

@Component({selector:"kit-select-field",imports:[Field],changeDetection:ChangeDetectionStrategy.OnPush,
  template:fieldStart+`<select #control `+attributes+` (change)="valueChange.emit(control.value)"><ng-content/></select>`+fieldEnd})
export class SelectField extends NativeField {}

@Component({selector:"kit-code-field",imports:[Field],changeDetection:ChangeDetectionStrategy.OnPush,
  template:`<kit-field class="kit-code" [label]="label" [controlId]="controlId" [hint]="hint" [error]="error" [bare]="bare">
    <input #control `+attributes+` autocomplete="one-time-code" [inputMode]="letters ? 'text' : 'numeric'" (input)="clean(control)">
    <span class="kit-code-boxes" aria-hidden="true">@for (i of slots; track i) {
      <i [attr.data-at]="i===cursor || null">{{characters[i]}}</i>
    }</span>
  </kit-field>`})
export class CodeField extends NativeField {
  @Input({transform:numberAttribute}) length=6;
  @Input({transform:booleanAttribute}) letters=false;
  @Output() readonly complete=new EventEmitter<string>();
  slots:number[]=[];
  characters:string[]=[];
  cursor=0;
  ngOnChanges() {
    if (this.slots.length!==this.length) this.slots=Array.from({length:this.length},(_,i)=>i);
    this.characters=Array.from(this.value);
    this.cursor=Math.min(this.characters.length,this.length-1);
  }
  clean(input:HTMLInputElement) {
    const chars=Array.from(input.value.replace(this.letters ? /[^\p{L}\p{N}]/gu : /\D/g,"")).slice(0,this.length);
    input.value=chars.join("");
    this.valueChange.emit(input.value);
    if (chars.length===this.length) this.complete.emit(input.value);
  }
}

@Component({selector:"kit-slider,label[kitSlider]",changeDetection:ChangeDetectionStrategy.OnPush,host:{class:"kit-slider"},
  template:`<span>{{label}}</span><output>{{text ?? value}}</output>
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

export type Segment<T extends string=string> = {value:T; label:string; tone?:"up"|"down"; disabled?:boolean};
@Directive({host:{class:"kit-segments",role:"group","[attr.aria-label]":"label","[attr.data-fill]":"fill || null",
  "[attr.data-look]":"look","[attr.data-columns]":"columns","[style.--columns]":"columns","(keydown)":"key($event)"}})
abstract class Buttons<T extends string> {
  private readonly host=hostElement();
  @Input({required:true}) options:readonly Segment<T>[]=[];
  @Input({required:true}) label!:string;
  @Input() name?:string;
  @Input() columns?:number;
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
  choose(value:T) { this.valueChange.emit(this.on(value) ? this.value.filter(v=>v!==value) : [...this.value,value]); }
}
