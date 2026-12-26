import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from "@angular/core";
import type { Text, Tone } from "./primitives.js";

@Component({selector:"kit-alert,[kitAlert]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{"[attr.title]":"null",class:"kit-message kit-alert",role:"note","[attr.data-tone]":"tone"},
  template:`<ng-content select="[kitLead]"/><div><strong>{{title}}</strong><div><ng-content/></div></div><ng-content select="[kitActions]"/>
    @if (dismiss.observed) {<button type="button" class="kit-alert-close" [attr.aria-label]="closeLabel" (click)="dismiss.emit()">×</button>}`})
export class Alert {
  @Input({required:true}) title!: Text;
  @Input() tone: Tone = "flat";
  @Input() closeLabel = "Close";
  /** Listen to it to get a button that takes the message away. */
  @Output() readonly dismiss = new EventEmitter<void>();
}
