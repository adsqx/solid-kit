import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, ContentChild, Directive, ElementRef, Input, TemplateRef, booleanAttribute, inject, type OnDestroy } from "@angular/core";
import { drag } from "../../src/drag.js";
import { uid } from "./shared.js";

/** A sticker with a rim. `motion`: stick lands once, float and sway go on. `movable` ones can be dragged about.
 * It says what it says; one that is only an ornament takes aria-hidden. */
@Directive({selector:"[kitSticker]",host:{class:"kit-sticker","[attr.data-shape]":"shape","[attr.data-tone]":"tone","[attr.data-motion]":"motion","[attr.data-movable]":"movable ? '' : null","[style.--turn]":"turn == null ? null : turn + 'deg'"}})
export class Sticker implements OnDestroy {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private stop?: (() => void) | undefined;
  @Input() shape: "label" | "round" | "burst" | "tape" = "label";
  @Input() tone: "accent" | "ink" | "paper" | "up" | "down" = "accent";
  @Input() motion?: "stick" | "float" | "sway";
  /** Degrees. */
  @Input() turn?: number;
  @Input({transform:booleanAttribute}) get movable() { return this.held; }
  set movable(value: boolean) {
    if (value === this.held) return;
    this.held = value; this.stop?.();
    this.stop = value && typeof PointerEvent !== "undefined" ? drag(this.element) : undefined;
  }
  private held = false;
  ngOnDestroy() { this.stop?.(); }
}

/** A rubber stamp: words around a ring, a word or a sign in the middle. Read out as one picture. */
@Component({selector:"kit-stamp",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-stamp",role:"img","[attr.aria-label]":"text","[attr.data-tone]":"tone","[attr.data-motion]":"motion","[style.--turn]":"turn == null ? null : turn + 'deg'"},
  template:`<svg viewBox="0 0 120 120" aria-hidden="true"><path [attr.id]="id" stroke="none" d="M60 17a43 43 0 1 1-.01 0"/><circle cx="60" cy="60" r="57" stroke-width="2.6"/><circle cx="60" cy="60" r="52.5"/><circle cx="60" cy="60" r="34"/>
    <text class="kit-stamp-ring" textLength="262"><textPath [attr.href]="'#' + id">{{text}}</textPath></text><text class="kit-stamp-center" x="60" y="67">{{center}}</text></svg>`})
export class Stamp {
  readonly id = uid();
  @Input({required:true}) text!: string;
  @Input() center = "★";
  @Input() tone: "accent" | "ink" | "up" | "down" = "accent";
  @Input() motion?: "stick" | "spin";
  /** Degrees. */
  @Input() turn?: number;
}

/** Words under a highlighter. `motion` draws the stroke. */
@Directive({selector:"mark[kitMarker]",host:{class:"kit-marker","[attr.data-motion]":"motion ? '' : null"}})
export class Marker {
  @Input({transform:booleanAttribute}) motion = false;
}

/** A strip that runs round and round; it stops under the pointer and in focus, and stands still for people who want less motion.
 * What runs is a template, because it is shown twice: `<kit-marquee label="Rates"><ng-template>…</ng-template></kit-marquee>`. */
@Component({selector:"kit-marquee",changeDetection:ChangeDetectionStrategy.OnPush,imports:[NgTemplateOutlet],
  host:{class:"kit-marquee",role:"group",tabindex:"0","[attr.aria-label]":"label"},
  template:`<div><ng-container [ngTemplateOutlet]="strip ?? null"/></div><div aria-hidden="true" inert><ng-container [ngTemplateOutlet]="strip ?? null"/></div>`})
export class Marquee {
  @Input({required:true}) label!: string;
  @ContentChild(TemplateRef) protected strip?: TemplateRef<unknown>;
}

/** Up to seven things held like cards; the one that is pointed at comes out. */
@Directive({selector:"[kitFan]",host:{class:"kit-fan"}})
export class Fan {}
