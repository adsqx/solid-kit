import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, ViewChild, afterNextRender, booleanAttribute } from "@angular/core";
import { CloseIcon, Icon } from "./icons.js";
import { type Side } from "./popup.js";
import { KitButton } from "./primitives.js";
import { uid, windows, windowsChanged, renderNow } from "./shared.js";

const locks = new WeakMap<Document,{count:number;overflow:string;gutter:string}>();
function lock(doc:Document) {
  const root=doc.documentElement, style=root.style;
  const state=locks.get(doc) ?? {count:0,overflow:style.overflow,gutter:style.scrollbarGutter};
  if (!state.count++) {
    locks.set(doc,state);
    if (window.innerWidth>root.clientWidth) style.scrollbarGutter="stable";
    style.overflow="hidden";
  }
  return ()=>{
    if (--state.count) return;
    style.overflow=state.overflow;
    style.scrollbarGutter=state.gutter;
    locks.delete(doc);
  };
}

const modal=`<dialog #panel class="kit-dialog" [attr.data-side]="side" [attr.role]="alert ? 'alertdialog' : null"
  [attr.aria-labelledby]="id" [attr.aria-describedby]="description ? id+'-hint' : null"
  (keydown)="key($event)" (cancel)="cancel($event)" (close)="closed()" (pointerdown)="press($event)" (click)="click($event)">
  <header class="kit-dialog-head" (pointerdown)="drag($event)" (pointermove)="drag($event)"
    (pointerup)="drag($event)" (pointercancel)="drag($event)">
    <div><h2 class="kit-title" [id]="id" tabindex="-1">{{title}}</h2>
      @if (description) {<p class="kit-hint" [id]="id+'-hint'">{{description}}</p>}
    </div>
    @if (closeLabel && !alert) {<button kitButton look="icon" [attr.aria-label]="closeLabel" (click)="dismiss()"><svg [kitIcon]="cross"/></button>}
  </header>
  <div class="kit-dialog-body"><ng-content/></div>
  <footer class="kit-dialog-foot"><ng-content select="[kitFooter]"/>
    @if (alert) {
      <button kitButton autofocus (click)="dismiss()">{{cancelLabel}}</button>
      <button kitButton look="solid" [tone]="tone" [busy]="busy" [disabled]="busy" (click)="agree()">{{confirmLabel}}</button>
    }
  </footer>
</dialog>`;

@Component({selector:"kit-dialog",changeDetection:ChangeDetectionStrategy.OnPush,host:{"[attr.title]":"null"},imports:[Icon,KitButton],template:modal})
export class Dialog {
  private readonly fresh=renderNow();
  readonly cross=CloseIcon;
  readonly id=uid();
  readonly alert:boolean=false;
  @Input({required:true}) title!:string;
  @Input() description?:string;
  @Input() closeLabel="Close";
  @Input() cancelLabel="Cancel";
  @Input() confirmLabel="Confirm";
  @Input() tone?:"up"|"down";
  @Input() side?:Side;
  @Input({transform:booleanAttribute}) outside=false;
  @Input({transform:booleanAttribute}) open=false;
  @Input({transform:booleanAttribute}) busy=false;
  @Output() readonly openChange=new EventEmitter<boolean>();
  @Output() readonly dismissRequest=new EventEmitter<void>();
  @Output() readonly confirm=new EventEmitter<void>();
  @ViewChild("panel",{static:true}) private panel!:ElementRef<HTMLDialogElement>;
  private ready=false;
  private unlock?:()=>void;
  private opener?:HTMLElement;
  private pressed=false;
  private start?:number;
  constructor() { afterNextRender(()=>{ this.ready=true; this.sync(); }); }
  ngOnChanges() { if (this.ready) queueMicrotask(()=>this.sync()); }
  ngOnDestroy() { this.ready=false; this.release(); }
  dismiss() { this.openChange.emit(false); this.dismissRequest.emit(); }
  protected agree() { this.fresh(); if (!this.busy) this.confirm.emit(); }
  key(event:KeyboardEvent) {
    if (event.key!=="Escape" || event.defaultPrevented || event.isComposing || this.panel.nativeElement.querySelector(":popover-open")) return;
    event.preventDefault();
    event.stopPropagation();
    this.dismiss();
  }
  cancel(event:Event) {
    if (event.target!==this.panel.nativeElement || event.defaultPrevented) return;
    event.preventDefault(); this.dismiss();
  }
  closed() {
    if (!this.ready || !this.open || this.panel.nativeElement.open) return;
    this.dismiss();
    this.sync();
  }
  press(event:MouseEvent) {
    const box=this.panel.nativeElement.getBoundingClientRect();
    this.pressed=event.target===this.panel.nativeElement && (event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom);
  }
  click(event:MouseEvent) {
    if (this.outside && !this.alert && this.pressed && event.target===this.panel.nativeElement) this.dismiss();
    this.pressed=false;
  }
  drag(event:PointerEvent) {
    if (this.side!=="top" && this.side!=="bottom") return;
    if (event.type==="pointerdown") {
      if ((event.target as Element).closest("a,button,input")) return;
      this.start=event.clientY;
      (event.currentTarget as Element).setPointerCapture(event.pointerId);
    } else if (this.start!=null) {
      const dir=this.side==="top" ? -1 : 1, n=Math.max(0,(event.clientY-this.start)*dir);
      this.panel.nativeElement.style.translate=event.type==="pointermove" ? "0 "+n*dir+"px" : "";
      if (event.type!=="pointermove") this.start=undefined;
      if (event.type==="pointerup" && n>80) this.dismiss();
    }
  }
  private sync() {
    if (!this.ready) return;
    if (!this.open) { this.release(); return; }
    const panel=this.panel.nativeElement;
    if (panel.open) return;
    if (!this.unlock) {
      this.opener=panel.ownerDocument.activeElement as HTMLElement;
      this.unlock=lock(panel.ownerDocument);
    }
    panel.showModal();
    windows.push(panel); for (const change of windowsChanged) change();
    (panel.querySelector<HTMLElement>("[autofocus]") ?? panel.querySelector<HTMLElement>("h2"))?.focus({preventScroll:true});
  }
  private release() {
    if (!this.unlock) return;
    const panel=this.panel.nativeElement;
    if (panel.open) panel.close();
    const at=windows.indexOf(panel); if (at>=0) windows.splice(at,1);
    for (const change of windowsChanged) change();
    this.unlock(); this.unlock=undefined;
    if (this.opener?.isConnected && panel.ownerDocument.activeElement===panel.ownerDocument.body) this.opener.focus({preventScroll:true});
  }
}
@Component({selector:"kit-sheet",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Icon,KitButton],template:modal})
export class Sheet extends Dialog { override side:Side="right"; override outside=true; }
@Component({selector:"kit-alert-dialog",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Icon,KitButton],template:modal})
export class AlertDialog extends Dialog { override readonly alert=true; }
