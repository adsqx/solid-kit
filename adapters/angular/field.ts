import { ChangeDetectionStrategy, Component, Directive, Input, booleanAttribute } from "@angular/core";
import { uid } from "./shared.js";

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
