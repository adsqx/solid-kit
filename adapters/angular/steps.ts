import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, booleanAttribute } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";

export type Step={id:string; label:string; note?:string};

@Component({selector:"kit-stepper",imports:[NgTemplateOutlet],changeDetection:ChangeDetectionStrategy.OnPush,
  template:`<ol class="kit-steps" [attr.aria-label]="label" [attr.data-vertical]="vertical || null">
    @for (step of steps; track step.id; let i=$index) {
      <li [attr.data-done]="i<at || null" [attr.aria-current]="i===at ? 'step' : null">
        @if (currentChange.observed && i<at) {<button type="button" class="kit-step-head" (click)="currentChange.emit(step.id)"><ng-container *ngTemplateOutlet="words; context: {$implicit: step}"/></button>}
        @else {<span class="kit-step-head"><ng-container *ngTemplateOutlet="words; context: {$implicit: step}"/></span>}
      </li>
    }
  </ol>
  <ng-template #words let-step><span>{{step.label}}@if (step.note) {<small>{{step.note}}</small>}</span></ng-template>`})
export class Stepper {
  @Input({required:true}) label!:string;
  @Input({required:true}) steps:readonly Step[]=[];
  /** Id of the step one is on. */
  @Input({required:true}) current!:string;
  @Input({transform:booleanAttribute}) vertical=false;
  /** Listen and the steps before the current one are buttons that go back. */
  @Output() readonly currentChange=new EventEmitter<string>();
  get at() { return this.steps.findIndex(step=>step.id===this.current); }
}
