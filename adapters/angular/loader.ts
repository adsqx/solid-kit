import { ChangeDetectionStrategy, Component, Input } from "@angular/core";
import { clamp } from "./shared.js";

/** A wait that says what it is waiting for. `value` is 0 to 100; without one the bar runs. */
@Component({selector:"kit-loader",changeDetection:ChangeDetectionStrategy.OnPush,host:{class:"kit-loader"},
  template:`<span class="kit-loader-label">{{label}}</span><span class="kit-loader-note" aria-live="polite">{{note}}</span>@if (at !== undefined) {<span class="kit-loader-value" aria-hidden="true">{{round(at)}} %</span>}
    <div class="kit-loader-bar" role="progressbar" [attr.aria-label]="label" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="at === undefined ? null : round(at)" [attr.data-busy]="at === undefined ? '' : null" [style.--at]="(at ?? 0) / 100"></div>`})
export class Loader {
  readonly round = Math.round;
  @Input({required:true}) label!: string;
  @Input() note = "";
  @Input() value?: number;
  get at() { return this.value === undefined ? undefined : clamp(this.value); }
}
