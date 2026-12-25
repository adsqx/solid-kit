import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, booleanAttribute } from "@angular/core";
import { areaAt, areaKey, colorWords, hexOf, readColor, typedColor, type ColorLabels, type Hsva } from "../../src/color-model.js";
import { Field, FieldState } from "./forms.js";
import { Popover } from "./overlays.js";

export type { ColorLabels } from "../../src/color-model.js";

@Component({selector:"kit-color-field",imports:[Field,Popover],changeDetection:ChangeDetectionStrategy.OnPush,host:{class:"kit-color-field"},
  template:`<kit-field [label]="label" [controlId]="controlId" [hint]="hint" [error]="error" [bare]="bare">
    <kit-popover [label]="say('pick')" align="start" triggerLook="icon" triggerClass="kit-color-trigger" [attr.inert]="locked ? '' : null">
      <span kitTrigger class="kit-color-swatch" aria-hidden="true" [style.--kit-color]="shown"></span>
      <div class="kit-color">
        <div class="kit-color-area" role="slider" tabindex="0" autofocus [attr.aria-label]="say('area')" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="round(color.s)"
          [attr.aria-valuetext]="say('saturation')+' '+round(color.s)+'%, '+say('brightness')+' '+round(color.v)+'%'" [style.--kit-hue]="color.h"
          (pointerdown)="press($event)" (pointermove)="drag($event)" (pointerup)="done()" (keydown)="key($event)">
          <i [style.left.%]="color.s" [style.top.%]="100-color.v"></i></div>
        <input #hue type="range" class="kit-color-hue" [attr.aria-label]="say('hue')" min="0" max="359" [value]="round(color.h)" (input)="set('h',hue.valueAsNumber)" (change)="done()">
        @if (alpha) {<input #opacity type="range" class="kit-color-alpha" [attr.aria-label]="say('opacity')" min="0" max="100" [value]="round(color.a*100)" [attr.aria-valuetext]="round(color.a*100)+'%'" [style.--kit-color]="solid" (input)="set('a',opacity.valueAsNumber/100)" (change)="done()">}
        @if (swatches) {<div class="kit-color-swatches">@for (swatch of swatches; track swatch) {<button type="button" class="kit-color-swatch" [attr.aria-label]="swatch" [attr.aria-pressed]="swatch===value" [style.--kit-color]="swatch" (click)="choose(swatch)"></button>}</div>}
      </div>
    </kit-popover>
    <input #control class="kit-color-text" type="text" autocomplete="off" spellcheck="false" [id]="controlId" [attr.aria-describedby]="description" [attr.aria-invalid]="error ? true : null"
      [attr.name]="name" [attr.placeholder]="placeholder || null" [value]="draft ?? value" [disabled]="disabled" [readOnly]="readonly" [required]="required"
      (input)="draft=control.value" (blur)="commit()" (keydown)="typed($event)">
  </kit-field>`})
export class ColorField extends FieldState {
  @Input() value="";
  @Input({transform:booleanAttribute}) alpha=true;
  @Input() swatches?:readonly string[];
  @Input() labels?:ColorLabels;
  @Input() name?:string;
  @Input() placeholder="";
  @Input({transform:booleanAttribute}) disabled=false;
  @Input({transform:booleanAttribute}) readonly=false;
  @Input({transform:booleanAttribute}) required=false;
  @Output() readonly valueChange=new EventEmitter<string>();
  @Output() readonly valueCommit=new EventEmitter<string>();
  readonly round=Math.round;
  draft?:string;
  private picked?:{from:string;color:Hsva};
  private read?:{from:string;color:Hsva};
  private last="";
  get locked() { return this.disabled || this.readonly; }
  get color():Hsva {
    if (this.picked?.from===this.last) return this.picked.color;
    if (this.read?.from!==this.last) this.read={from:this.last,color:readColor(this.last) ?? {h:0,s:0,v:0,a:1}};
    return this.read.color;
  }
  get shown() { return this.value ? hexOf(this.color,this.alpha) : "transparent"; }
  get solid() { return hexOf(this.color,false); }
  say(word:keyof typeof colorWords) { return this.labels?.[word] ?? colorWords[word]; }
  // Two events can come before the next render, so the newest value is kept here; a render brings back the owner's.
  ngDoCheck() { this.last=this.value; }
  private emit(value:string) { if (value!==this.last) { this.last=value; this.valueChange.emit(value); } }
  private pick(color:Hsva) { const from=hexOf(color,this.alpha); this.picked={from,color}; this.emit(from); }
  set(part:"h"|"a",value:number) { this.pick({...this.color,[part]:value}); }
  done() { this.valueCommit.emit(this.last); }
  choose(value:string) { this.emit(value); this.valueCommit.emit(value); }
  press(event:PointerEvent) {
    if (event.button) return;
    const area=event.currentTarget as HTMLElement;
    event.preventDefault(); area.focus(); area.setPointerCapture(event.pointerId); this.drag(event);
  }
  drag(event:PointerEvent) {
    const area=event.currentTarget as HTMLElement;
    if (area.hasPointerCapture(event.pointerId)) this.pick(areaAt(this.color,event.clientX,event.clientY,area.getBoundingClientRect()));
  }
  key(event:KeyboardEvent) { const next=areaKey(this.color,event.key,event.shiftKey); if (next) { event.preventDefault(); this.pick(next); this.done(); } }
  commit() {
    const typed=this.draft;
    if (typed===undefined) return;
    this.draft=undefined;
    const value=typedColor(typed);
    if (value===undefined) return;
    this.emit(value); this.valueCommit.emit(value);
  }
  typed(event:KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key==="Enter") this.commit();
    else if (event.key==="Escape" && this.draft!==undefined) { event.preventDefault(); event.stopPropagation(); this.draft=undefined; }
  }
}
