import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, ViewChild, ElementRef, booleanAttribute, numberAttribute } from "@angular/core";
import { addTags } from "../../src/tags-model.js";
import { Field, FieldState } from "./forms.js";

@Component({selector:"kit-tags-input",imports:[Field],changeDetection:ChangeDetectionStrategy.OnPush,host:{class:"kit-tags"},
  template:`<kit-field [label]="label" [controlId]="controlId" [hint]="hint" [error]="error" [bare]="bare">
    @for (tag of tags; track tag) {<span class="kit-chip kit-badge">{{tag}}
      <button type="button" [disabled]="disabled || readonly" [attr.aria-label]="removeLabel+' '+tag" (click)="remove(tag)">×</button></span>}
    @if (name) { @for (tag of tags; track tag) {<input type="hidden" [name]="name" [value]="tag" [disabled]="disabled">} }
    <input #control type="text" autocomplete="off" [id]="controlId" [attr.aria-describedby]="description" [attr.aria-invalid]="error ? true : null"
      [attr.placeholder]="placeholder || null" [value]="draft" [disabled]="disabled" [readOnly]="readonly"
      (input)="type(control.value)" (paste)="paste($event)" (blur)="draft.trim() && add(draft)" (keydown)="key($event)">
  </kit-field>`})
export class TagsInput extends FieldState {
  @Input({required:true}) value:readonly string[]=[];
  /** Most tags it takes. */
  @Input({transform:numberAttribute}) max=Infinity;
  /** Which words may be tags: `text => text.includes("@")`. */
  @Input() accept?:(tag:string)=>boolean;
  @Input() removeLabel="Remove";
  @Input() name?:string;
  @Input() placeholder="";
  @Input({transform:booleanAttribute}) disabled=false;
  @Input({transform:booleanAttribute}) readonly=false;
  @Output() readonly valueChange=new EventEmitter<string[]>();
  @ViewChild("control") private control!:ElementRef<HTMLInputElement>;
  draft="";
  // Two events can come before the next render, so the newest list is kept here; a render brings back the owner's.
  private latest?:readonly string[];
  get tags() { return this.latest ?? this.value; }
  ngDoCheck() { this.latest=undefined; }
  private say(tags:string[]) { this.latest=tags; this.valueChange.emit(tags); }
  add(text:string) {
    const made=addTags(this.tags,text,{max:this.max,accept:this.accept});
    this.draft=made.left;
    if (this.control) this.control.nativeElement.value=made.left;
    if (made.changed) this.say(made.tags);
  }
  remove(tag:string) { this.say(this.tags.filter(other=>other!==tag)); this.control.nativeElement.focus(); }
  type(text:string) { if (/[,;\n]/.test(text)) this.add(text); else this.draft=text; }
  paste(event:ClipboardEvent) {
    const text=event.clipboardData?.getData("text") ?? "";
    if (!event.defaultPrevented && !this.disabled && !this.readonly && /[,;\n\t]/.test(text)) { event.preventDefault(); this.add(this.draft+text); }
  }
  key(event:KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || this.disabled || this.readonly) return;
    if (event.key==="Enter" && this.draft.trim()) { event.preventDefault(); this.add(this.draft); }
    else if (event.key==="Backspace" && !this.draft && this.tags.length) { event.preventDefault(); this.remove(this.tags.at(-1)!); }
  }
}
