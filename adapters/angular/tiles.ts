import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, ContentChild, EventEmitter, Injector, Input, Output, TemplateRef, afterNextRender, booleanAttribute, inject } from "@angular/core";
import { hostElement, uid } from "./shared.js";

export type Tile<T extends string = string> = { value: T; label: string; eyebrow?: string; hint?: string; disabled?: boolean };
/** One out of a wall of cards: tracks, plans, ways of delivery. Native radio buttons, so arrows, forms and readers just work.
 * A picture for each comes from a template: `<kit-tiles …><ng-template let-item>…</ng-template></kit-tiles>`. */
@Component({selector:"kit-tiles",changeDetection:ChangeDetectionStrategy.OnPush,imports:[NgTemplateOutlet],
  host:{class:"kit-tiles",role:"radiogroup","[attr.aria-label]":"label"},
  template:`@for (item of options; track item.value) {<label class="kit-tile"><input type="radio" [name]="name" [value]="item.value" [checked]="value === item.value" [disabled]="disabled || !!item.disabled" (change)="choose(item.value)"/>
    @if (media) {<span class="kit-tile-media"><ng-container [ngTemplateOutlet]="media" [ngTemplateOutletContext]="{$implicit:item}"/></span>}@if (item.eyebrow) {<span class="kit-eyebrow">{{item.eyebrow}}</span>}<strong>{{item.label}}</strong>@if (item.hint) {<small>{{item.hint}}</small>}</label>}`})
export class Tiles<T extends string> {
  private readonly host = hostElement();
  private readonly injector = inject(Injector);
  @Input({required:true}) label!: string;
  @Input({required:true}) options: readonly Tile<T>[] = [];
  @Input() name = uid();
  @Input() value?: T | undefined;
  @Input({transform:booleanAttribute}) disabled = false;
  @Output() readonly valueChange = new EventEmitter<T>();
  @ContentChild(TemplateRef) protected media?: TemplateRef<{ $implicit: Tile<T> }>;
  choose(next: T) {
    this.valueChange.emit(next);
    // The browser has already moved the mark: when the page keeps the old value, it goes back.
    afterNextRender(() => { for (const radio of this.host.querySelectorAll<HTMLInputElement>(".kit-tile > input")) radio.checked = radio.value === this.value; }, { injector: this.injector });
  }
}
