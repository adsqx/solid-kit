import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, booleanAttribute } from "@angular/core";
import { sortFiles, type Rejected } from "../../src/files-model.js";

export type { Rejected } from "../../src/files-model.js";

@Component({selector:"kit-file-drop",changeDetection:ChangeDetectionStrategy.OnPush,
  template:`<label class="kit-file-drop" [attr.data-over]="over || null" (dragover)="drag($event)" (dragleave)="leave($event)" (drop)="drop($event)">
    <input #control type="file" [attr.aria-label]="label" [attr.accept]="accept" [multiple]="multiple" [disabled]="disabled" [attr.name]="name" (change)="chosen(control)">
    <ng-content><strong>{{label}}</strong><span>{{hint ?? 'Drop files here or press to choose'}}</span></ng-content>
  </label>`})
export class FileDrop {
  @Input({required:true}) label!:string;
  /** As on an input: ".pdf,image/*". */
  @Input() accept?:string;
  @Input({transform:booleanAttribute}) multiple=false;
  /** Bytes. */
  @Input() maxSize?:number;
  @Input({transform:booleanAttribute}) disabled=false;
  @Input() name?:string;
  @Input() hint?:string;
  @Output() readonly files=new EventEmitter<File[]>();
  @Output() readonly rejected=new EventEmitter<Rejected[]>();
  /** Once for each drop and each choice, with what gets in and what does not. */
  @Output() readonly choose=new EventEmitter<{files:File[];rejected:Rejected[]}>();
  over=false;
  private take(files:Iterable<File>) {
    const sorted=sortFiles(files,{accept:this.accept,multiple:this.multiple,maxSize:this.maxSize});
    if (sorted.rejected.length) this.rejected.emit(sorted.rejected);
    if (sorted.taken.length) this.files.emit(sorted.taken);
    if (sorted.rejected.length+sorted.taken.length) this.choose.emit({files:sorted.taken,rejected:sorted.rejected});
  }
  chosen(input:HTMLInputElement) { this.take(input.files ?? []); if (!this.name) input.value=""; }
  drag(event:DragEvent) {
    if (this.disabled || !event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault(); event.dataTransfer.dropEffect="copy"; this.over=true;
  }
  leave(event:DragEvent) { if (!(event.relatedTarget instanceof Node && (event.currentTarget as Element).contains(event.relatedTarget))) this.over=false; }
  drop(event:DragEvent) { this.over=false; event.preventDefault(); if (!this.disabled && event.dataTransfer) this.take(event.dataTransfer.files); }
}
