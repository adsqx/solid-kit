import { ChangeDetectionStrategy, Component, Input, booleanAttribute } from "@angular/core";
import { clamp } from "./shared.js";

export type Bar = {label:string; value:number};
@Component({selector:"kit-bar-chart,[kitBarChart]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-bars",role:"group",tabindex:"0","[attr.aria-label]":"label",
    "(keydown)":"key($event)","(pointerleave)":"at=-1","(blur)":"at=-1"},
  template:`<ul [style.height]="height" [style.--zero]="zero">
    @for (bar of display; track $index) {
      <li (pointerenter)="at=$index" [attr.data-on]="at===$index || null" [attr.aria-label]="bar.label + ': ' + bar.text">
        <i [attr.data-down]="bar.down || null" [attr.data-tone]="signed ? bar.down ? 'down' : 'up' : null" [style.--size]="bar.size"></i>
        <span aria-hidden="true">{{bar.label}}</span>
      </li>
    }
  </ul>
  @if (display[at]; as bar) {
    <div role="status" class="kit-tip" [style.left]="'clamp(3.5rem, ' + (at+.5)/display.length*100 + '%, 100% - 3.5rem)'">
      <strong>{{bar.text}}</strong><span>{{bar.label}}</span>
    </div>
  }`})
export class BarChart {
  @Input({required:true}) label!: string;
  @Input({required:true}) bars: readonly Bar[] = [];
  @Input() format: (value:number) => string = String;
  @Input() height = "12rem";
  @Input({transform:booleanAttribute}) signed = false;
  at = -1;
  display: {label:string; text:string; size:number; down:boolean}[] = [];
  zero = "0%";
  ngOnChanges() {
    let low = 0, high = 0;
    for (const {value} of this.bars) { low = Math.min(low,value); high = Math.max(high,value); }
    const span = high - low || 1;
    this.zero = (-low/span*100) + "%";
    this.display = this.bars.map(({label,value}) => ({label,text:this.format(value),size:Math.abs(value)/span,down:value<0}));
  }
  key(event:KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step || event.defaultPrevented) return;
    event.preventDefault();
    this.at = clamp(this.at < 0 && step < 0 ? this.bars.length - 1 : this.at + step,0,this.bars.length - 1);
  }
}
