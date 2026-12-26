import { ChangeDetectionStrategy, Component, Directive, EventEmitter, Input, Output, booleanAttribute, numberAttribute } from "@angular/core";
import { Field, FieldState } from "./field.js";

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
