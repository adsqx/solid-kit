import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, booleanAttribute } from "@angular/core";
import { factor, nudge, numberKey, parseNumber, within } from "../../src/number-model.js";
import { Field, FieldState } from "./forms.js";
import { KitButton } from "./primitives.js";

export function optionalNumber(value:number|string|null|undefined):number|undefined { return value==null || value==="" ? undefined : Number(value); }

@Component({selector:"kit-number-field",imports:[Field,KitButton],changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-number","[attr.data-scrub]":"scrubs || null","(pointerdown)":"press($event)","(pointermove)":"move($event)","(pointerup)":"release()","(pointercancel)":"release()"},
  template:`<kit-field [label]="label" [controlId]="controlId" [hint]="hint" [error]="error" [bare]="bare">
    <ng-content select="[kitPrefix]" ngProjectAs="[kitPrefix]"/>
    <input #control [id]="controlId" type="text" role="spinbutton" autocomplete="off" [attr.inputmode]="min!=null && min>=0 ? 'decimal' : 'text'"
      [attr.aria-describedby]="description" [attr.aria-invalid]="error ? true : null" [attr.aria-valuenow]="value" [attr.aria-valuemin]="min" [attr.aria-valuemax]="max"
      [attr.aria-valuetext]="value===null ? null : value+(unit ?? '')" [attr.name]="name" [attr.placeholder]="placeholder || null" [value]="draft ?? text"
      [disabled]="disabled" [readOnly]="readonly" [required]="required" (input)="draft=control.value" (blur)="commit()" (keydown)="key($event)">
    <ng-container kitSuffix><ng-content select="[kitSuffix]"/>
      @if ((units?.length ?? 0)>1) {<select class="kit-number-unit" [attr.aria-label]="unitLabel" [disabled]="locked" (change)="chooseUnit($event)">
        @for (choice of units; track choice) {<option [value]="choice" [selected]="choice===unit">{{choice}}</option>}</select>} @else {{{unit}}}
      @if (steppers) {<span class="kit-number-steps">
        <button kitButton look="icon" tabindex="-1" [attr.aria-label]="decreaseLabel" [disabled]="locked || value!==null && value<=(min ?? -infinity)" (click)="stepBy(-1,$event)">−</button>
        <button kitButton look="icon" tabindex="-1" [attr.aria-label]="increaseLabel" [disabled]="locked || value!==null && value>=(max ?? infinity)" (click)="stepBy(1,$event)">+</button>
      </span>}
    </ng-container>
  </kit-field>`})
export class NumberField extends FieldState {
  @Input() value:number|null=null;
  @Input({transform:optionalNumber}) min?:number;
  @Input({transform:optionalNumber}) max?:number;
  @Input() step=1;
  @Input() unit?:string;
  @Input() units?:readonly string[];
  @Input() unitLabel="Unit";
  @Input({transform:booleanAttribute}) steppers=false;
  @Input() decreaseLabel="Decrease";
  @Input() increaseLabel="Increase";
  @Input({transform:booleanAttribute}) scrub=true;
  @Input() name?:string;
  @Input() placeholder="";
  @Input({transform:booleanAttribute}) disabled=false;
  @Input({transform:booleanAttribute}) readonly=false;
  @Input({transform:booleanAttribute}) required=false;
  @Output() readonly valueChange=new EventEmitter<number|null>();
  /** Once a change is over: typing, a key, a button or the end of a drag. */
  @Output() readonly valueCommit=new EventEmitter<number|null>();
  @Output() readonly unitChange=new EventEmitter<string>();
  readonly infinity=Infinity;
  draft?:string;
  private drag?:{x:number;value:number|null;moved:boolean};
  get locked() { return this.disabled || this.readonly; }
  get scrubs() { return this.scrub && !this.locked; }
  get text() { return this.value===null || !Number.isFinite(this.value) ? "" : String(this.value); }
  // Two events can come before the next render, so the newest value is kept here; a render brings back the owner's.
  private current:number|null=null;
  ngDoCheck() { this.current=this.value; }
  private say(value:number|null) { if (value!==this.current) { this.current=value; this.valueChange.emit(value); } return value; }
  /** Takes what was typed, if it is a number, and drops it. */
  private take() {
    const typed=this.draft;
    if (typed===undefined) return this.current;
    this.draft=undefined;
    const parsed=parseNumber(typed,this.units ?? (this.unit ? [this.unit] : []));
    if (!parsed) return this.current;
    if (parsed.unit && parsed.unit!==this.unit) this.unitChange.emit(parsed.unit);
    return this.say(parsed.value===null ? null : within(parsed.value,this.min,this.max));
  }
  commit() { if (this.draft!==undefined) this.valueCommit.emit(this.take()); }
  private by(count:number,size:number) { this.valueCommit.emit(this.say(nudge(this.take(),count,size,this.min,this.max))); }
  stepBy(direction:number,event:MouseEvent) { this.by(direction,this.step*factor(event)); }
  chooseUnit(event:Event) { this.unitChange.emit((event.target as HTMLSelectElement).value); }
  key(event:KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey) return;
    if (event.key==="Enter") this.commit();
    else if (event.key==="Escape" && this.draft!==undefined) { event.preventDefault(); event.stopPropagation(); this.draft=undefined; }
    else {
      const asked=numberKey(event.key,this.min,this.max);
      if (!asked || this.locked) return;
      event.preventDefault();
      if ("to" in asked) { this.take(); this.valueCommit.emit(this.say(asked.to)); } else this.by(asked.steps,this.step*factor(event));
    }
  }
  press(event:PointerEvent) {
    const handle=(event.target as Element).closest(".kit-field-label,.kit-field-icon");
    if (!handle || event.button || !this.scrubs) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    this.drag={x:event.clientX,value:this.take(),moved:false};
  }
  move(event:PointerEvent) {
    const drag=this.drag;
    if (!drag) return;
    const distance=Math.trunc(event.clientX-drag.x);
    if (!distance || !drag.moved && Math.abs(distance)<3) return;
    drag.moved=true; drag.x+=distance;
    const next=nudge(drag.value,distance,this.step*factor(event),this.min,this.max);
    if (next!==drag.value) this.valueChange.emit(next);
    drag.value=next;
  }
  release() { if (this.drag?.moved) this.valueCommit.emit(this.drag.value); this.drag=undefined; }
}
