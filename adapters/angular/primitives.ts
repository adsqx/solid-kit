import { initials } from "../../src/initials.js";
import { Component, ChangeDetectionStrategy, Directive, EventEmitter, Input, Output, booleanAttribute, inject } from "@angular/core";
import { drawn } from "../../src/coins.js";
import { ChevronIcon, Icon } from "./icons.js";
import { clamp, uid } from "./shared.js";

export type Tone = "up" | "down" | "flat";
export type ButtonLook = "solid" | "soft" | "quiet" | "icon" | "chip" | "tile" | "text";
export type CardTone = "plain" | "raised" | "glass" | "ghost" | "accent";
export type Text = string | number;

@Directive({selector:"button[kitButton]", host:{class:"kit-button",type:"button",
  "[attr.data-look]":"look", "[attr.data-tone]":"tone", "[attr.aria-busy]":"busy || null"}})
export class KitButton {
  @Input() look: ButtonLook = "soft";
  @Input() tone?: "up" | "down";
  @Input({transform:booleanAttribute}) busy = false;
}

@Component({selector:"a[kitLink]", changeDetection: ChangeDetectionStrategy.OnPush,
  host:{class:"kit-button","[attr.data-look]":"look","[attr.data-tone]":"tone"},
  template:`<ng-content/>@if (arrow) {<span aria-hidden="true">→</span>}`})
export class KitLink {
  @Input() look: ButtonLook = "text";
  @Input() tone?: "up" | "down";
  @Input({transform:booleanAttribute}) arrow = false;
}

@Directive({selector:"button[kitToggle]",host:{"[attr.aria-pressed]":"pressed","(click)":"toggle($event)"},
  hostDirectives:[{directive:KitButton,inputs:["look","tone","busy"]}]})
export class Toggle {
  @Input({transform:booleanAttribute}) pressed = false;
  @Output() readonly pressedChange = new EventEmitter<boolean>();
  toggle(event: MouseEvent) { if (!event.defaultPrevented) this.pressedChange.emit(!this.pressed); }
}

@Component({selector:"header[kitCardHeader],kit-card-header",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{"[attr.title]":"null",class:"kit-card-head","[attr.data-hint]":"hint ? '' : null","[attr.data-actions]":"actions ? '' : null"},
  template:`<div>
    @if (eyebrow) {<span class="kit-eyebrow">{{eyebrow}}</span>}
    @if (title != null) {
      @switch (level) {
        @case (2) {<h2 class="kit-title" [id]="headingId">{{title}}</h2>}
        @case (4) {<h4 class="kit-title" [id]="headingId">{{title}}</h4>}
        @default {<h3 class="kit-title" [id]="headingId">{{title}}</h3>}
      }
    }
    @if (hint) {<p class="kit-hint">{{hint}}</p>}
  </div><div class="kit-actions"><ng-content/></div>`})
export class CardHeader {
  @Input() headingId = uid();
  @Input() title?: Text;
  @Input() eyebrow?: string;
  @Input() hint?: string;
  @Input() level: 2 | 3 | 4 = 3;
  @Input({transform:booleanAttribute}) actions = false;
}

@Component({selector:"[kitCard],kit-card",changeDetection:ChangeDetectionStrategy.OnPush,imports:[CardHeader],
  host:{"[attr.title]":"null",class:"kit-card","[attr.data-tone]":"tone","[attr.aria-label]":"label","[attr.aria-labelledby]":"!label && title != null ? id : null"},
  template:`@if (title != null || eyebrow || hint || actions) {
    <header kitCardHeader [headingId]="id" [title]="title" [level]="level" [hint]="hint" [eyebrow]="eyebrow" [actions]="actions">
      <ng-content select="[kitActions]"/>
    </header>
  }
  <ng-content/><footer class="kit-card-foot">{{footer}}<ng-content select="[kitFooter]"/></footer>`})
export class Card {
  readonly id = uid();
  @Input() tone: CardTone = "plain";
  @Input() label?: string;
  @Input() title?: Text;
  @Input() eyebrow?: string;
  @Input() hint?: string;
  @Input() footer?: Text;
  @Input() level: 2 | 3 | 4 = 3;
  @Input({transform:booleanAttribute}) actions = false;
}

@Directive({selector:"[kitAccordion],kit-accordion",host:{class:"kit-accordion"}})
export class Accordion {
  readonly name = uid();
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

@Component({selector:"kit-stat,[kitStat]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-stat","[attr.data-size]":"size"},
  template:`<span class="kit-stat-label">{{label}}</span>
    <strong class="kit-stat-value" [attr.data-tone]="tone">{{value}}<ng-content/>@if (unit) {<small>{{unit}}</small>}</strong>
    @if (detail != null) {<small class="kit-stat-detail">{{detail}}</small>}`})
export class Stat {
  @Input({required:true}) label!: string;
  @Input() value?: Text;
  @Input() unit?: string;
  @Input() tone?: Tone;
  @Input() detail?: Text;
  @Input() size: "s" | "m" | "l" = "m";
}

@Directive({selector:"[kitBadge],kit-badge",host:{class:"kit-badge","[attr.data-tone]":"tone"}})
export class Badge { @Input() tone: Tone | "accent" = "flat"; }
@Directive({selector:"kbd[kitKbd]",host:{class:"kit-kbd"}})
export class Kbd {}
@Directive({selector:"[kitStatusDot],kit-status-dot",host:{class:"kit-dot","aria-hidden":"true","[attr.data-status]":"status"}})
export class StatusDot { @Input({required:true}) status!: "online" | "offline" | "busy"; }
@Directive({selector:"[kitDotStrip],kit-dot-strip",host:{class:"kit-dots","aria-hidden":"true","[attr.data-busy]":"busy || null"}})
export class DotStrip { @Input({transform:booleanAttribute}) busy = false; }

@Directive({selector:"[kitDotMeter],kit-dot-meter",host:{class:"kit-meter",role:"meter",
  "aria-valuemin":"0","aria-valuemax":"100","[attr.aria-label]":"label","[attr.aria-valuenow]":"percent",
  "[style.--at]":"(percent ?? 50) + '%'","[attr.data-empty]":"percent == null || null",
  "[attr.data-split]":"split || null","[attr.data-at]":"at || null"}})
export class DotMeter {
  @Input({required:true}) label!: string;
  @Input({required:true}) set value(value: number) { this.percent = Number.isFinite(value) ? Math.round(clamp(value)) : null; }
  @Input({transform:booleanAttribute}) split = false;
  @Input({transform:booleanAttribute}) at = false;
  percent: number | null = null;
}

@Directive({selector:"[kitProgress],kit-progress",host:{class:"kit-progress",role:"progressbar",
  "aria-valuemin":"0","aria-valuemax":"100","[attr.aria-label]":"label","[attr.aria-valuenow]":"percent",
  "[style.--at]":"(percent ?? 0) / 100","[attr.data-busy]":"percent == null || null"}})
export class Progress {
  @Input({required:true}) label!: string;
  @Input() set value(value: number | undefined) { this.percent = value != null && Number.isFinite(value) ? clamp(value) : null; }
  percent: number | null = null;
}

@Directive({selector:"[kitSpinner],kit-spinner",host:{class:"kit-spinner",
  "[attr.aria-hidden]":"said ? null : true","[attr.role]":"said ? 'status' : null","[attr.aria-label]":"said"}})
export class Spinner { @Input() label?: string; @Input("aria-label") ariaLabel?: string; get said() { return this.label ?? this.ariaLabel; } }
@Directive({selector:"[kitSkeleton],kit-skeleton",host:{class:"kit-skeleton","aria-hidden":"true","[attr.data-lines]":"lines","[style.--lines]":"lines"}})
export class Skeleton { @Input() lines?: number; }
@Directive({selector:"[kitMessage],kit-message",host:{class:"kit-message","[attr.data-tone]":"tone","[attr.role]":"tone === 'down' ? 'alert' : 'status'"}})
export class Message { @Input() tone: Tone = "flat"; }

@Component({selector:"kit-empty,[kitEmpty]",changeDetection:ChangeDetectionStrategy.OnPush,host:{"[attr.title]":"null",class:"kit-empty"},
  template:`<ng-content select="[kitLead]"/><strong>{{title}}</strong><ng-content/>`})
export class Empty { @Input({required:true}) title!: Text; }

@Component({selector:"kit-alert,[kitAlert]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{"[attr.title]":"null",class:"kit-message kit-alert",role:"note","[attr.data-tone]":"tone"},
  template:`<ng-content select="[kitLead]"/><div><strong>{{title}}</strong><div><ng-content/></div></div><ng-content select="[kitActions]"/>`})
export class Alert { @Input({required:true}) title!: Text; @Input() tone: Tone = "flat"; }

@Component({selector:"kit-wait,[kitWait]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{"[class.kit-waiting]":"!!label","[class.kit-wait]":"!label","[attr.role]":"label ? 'status' : null","[attr.aria-hidden]":"label ? null : true"},
  template:`@if (label) {<div class="kit-wait" aria-hidden="true"></div><span>{{label}}</span>}`})
export class Wait { @Input() label?: string; }

@Component({selector:"kit-avatar,[kitAvatar]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-avatar","aria-hidden":"true"},
  template:`@if (src && src !== failed) {<img [src]="src" alt="" loading="lazy" decoding="async" (error)="failed=src">}
            @else { {{initials(name)}} }`})
export class Avatar {
  protected readonly initials = initials;
  @Input({required:true}) name!: string;
  @Input() src?: string;
  failed?: string;
}

@Component({selector:"kit-coin,[kitCoin]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-coin","aria-hidden":"true","[attr.data-picture]":"picture || null"},
  template:`@switch (asset) {
    @case ("BTC") { <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#ee901d"/><path transform="rotate(13 12 12)" fill="#fff" fill-rule="evenodd" d="M7 6h2V4h1.7v2h1.5V4H14v2.1c4.4.7 4.2 4.4 2.2 5.3 2.9.9 2.5 5.9-2.2 6.4V20h-1.8v-2h-1.5v2H9v-2H6.5l.5-2h1.4V8H7zm4 2v3c4.7.3 4.9-3.3 0-3zm0 4.7v3.2c5.8.4 5.9-3.6 0-3.2Z"/></svg> }
    @case ("ETH") { <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#6078d7"/><path fill="#fff" d="M12 3 6.6 12 12 15.1l5.4-3.1zM6.6 13l5.4 7.7 5.4-7.7-5.4 3.2z"/><path fill="#2f4494" opacity=".42" d="M12 3v12.1l5.4-3.1zM12 16.2v4.5l5.4-7.7z"/></svg> }
    @case ("SOL") { <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#15151c"/><path fill="#38dfb3" d="M7.5 6.5h11L16 9H5z"/><path fill="#7fa7ec" d="M5 10.7h11l2.5 2.5h-11z"/><path fill="#bc7cf5" d="M7.5 15h11L16 17.5H5z"/></svg> }
    @default {
      @if (picture) {<img [src]="path + asset + '.svg'" alt="" loading="lazy" decoding="async" (error)="picture=false">}
      @else { {{letters}} }
    }
  }`})
export class Coin {
  @Input() path = "/coins/";
  @Input({required:true}) set symbol(value: string) {
    this.asset = value.replace(/^(.+)(USDT|USDC)$/, "$1").replace(/^10{2,}(?=\p{L})/u, "");
    this.picture = drawn.has(this.asset);
    this.letters = Array.from(this.asset).slice(0,2).join("");
  }
  asset = "";
  letters = "";
  picture = false;
}
export { drawn as coinMarks };
