import { ChangeDetectionStrategy, Component, Directive, Input, booleanAttribute, inject } from "@angular/core";
import { ChevronIcon, Icon } from "./icons.js";
import { type CardTone, type Text } from "./primitives.js";
import { uid } from "./shared.js";

@Directive({selector:"[kitAccordion],kit-accordion",host:{class:"kit-accordion"}})
export class Accordion {
  /** The browser keeps one open of all that have the same name on the page, and another application there counts from the same start. */
  readonly name = uid() + (typeof window === "undefined" ? "" : Math.random());
  @Input({transform:booleanAttribute}) single = false;
}

@Component({selector:"details[kitFold]",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Icon],
  host:{"[attr.title]":"null",class:"kit-fold","[attr.name]":"name ?? (group?.single ? group?.name : null)","[attr.data-tone]":"tone"},
  template:`<summary><span class="kit-title">{{title}}<ng-content select="[kitTitle]"/></span>
    <ng-content select="[kitBadge]"/><svg [kitIcon]="chevron"/></summary>
    <div class="kit-fold-body"><ng-content/></div>`})
export class Fold {
  readonly chevron = ChevronIcon;
  readonly group = inject(Accordion,{optional:true});
  @Input() title?: Text;
  @Input() name?: string;
  @Input() tone?: CardTone;
}
@Component({selector:"details[kitFoldCard]",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Icon],host:{class:"kit-card kit-fold","[attr.name]":"name ?? (group?.single ? group?.name : null)","[attr.data-tone]":"tone"},template:`<summary><span class="kit-title">{{title}}<ng-content select="[kitTitle]"/></span><ng-content select="[kitBadge]"/><svg [kitIcon]="chevron"/></summary><div class="kit-fold-body"><ng-content/></div>`})
export class FoldCard extends Fold {}
