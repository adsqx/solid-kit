import { ChangeDetectionStrategy, Component, DestroyRef, Directive, Input, afterNextRender, booleanAttribute, contentChild, inject } from "@angular/core";
import { type Text } from "./primitives.js";
import { hostElement } from "./shared.js";

@Directive({selector:"ul[kitRows],ol[kitRows]",host:{class:"kit-rows","[attr.aria-label]":"label"}})
export class Rows { @Input() label?: string; }
/** On an element inside a row: what stands at its end, in place of the plain `value` and `detail`. */
@Directive({selector:"[kitValue]"})
export class RowValue {}
@Directive({selector:"[kitDetail]"})
export class RowDetail {}
@Component({selector:"li[kitRow]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{"[attr.title]":"null",class:"kit-row","[attr.data-slim]":"valued() || detailed() ? null : ''","[attr.aria-busy]":"busy || null"},
  template:`<span class="kit-row-lead"><ng-content select="[kitLead]"/></span>
    <div class="kit-row-main"><strong>{{title}}<ng-content/></strong>@if (note != null) {<small>{{note}}</small>}</div>
    @if (valued() || detailed()) {
      <div class="kit-row-value"><strong>{{value}}<ng-content select="[kitValue]"/></strong>@if (detailed()) {<small [attr.data-tone]="tone">{{detail}}<ng-content select="[kitDetail]"/></small>}</div>
    }
    <div class="kit-row-actions"><ng-content select="[kitActions]"/></div>`})
export class Row {
  private readonly ownValue = contentChild(RowValue);
  private readonly ownDetail = contentChild(RowDetail);
  valued(): boolean { return this.value != null || Boolean(this.ownValue()); }
  detailed(): boolean { return this.detail != null || Boolean(this.ownDetail()); }
  @Input() title?: Text;
  @Input() value?: Text;
  @Input() note?: Text;
  @Input() detail?: Text;
  @Input() tone?: string;
  @Input({transform:booleanAttribute}) busy = false;
}

@Directive({selector:"dl[kitFacts]",host:{class:"kit-facts"}})
export class Facts {}
@Component({selector:"div[kitFact]",changeDetection:ChangeDetectionStrategy.OnPush,
  template:`<dt>{{label}}</dt><dd [attr.data-tone]="tone">{{value}}<ng-content/></dd>`})
export class Fact {
  @Input({required:true}) label!: string;
  @Input() tone?: string;
  @Input() value?: Text;
}

@Directive({selector:"[kitTable],kit-table",host:{class:"kit-table",role:"region",tabindex:"0","[attr.aria-label]":"label"}})
export class Table {
  @Input({required:true}) label!: string;
  constructor() {
    const box=hostElement(), destroy=inject(DestroyRef);
    afterNextRender(() => {
      const resize=new ResizeObserver(() => box.toggleAttribute("data-overflowing",box.scrollWidth>box.clientWidth+1));
      resize.observe(box);
      if (box.firstElementChild) resize.observe(box.firstElementChild);
      destroy.onDestroy(() => resize.disconnect());
    });
  }
}
