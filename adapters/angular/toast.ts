import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, Output, afterNextRender, inject } from "@angular/core";
import { CloseIcon, Icon } from "./icons.js";
import { KitButton, type Tone } from "./primitives.js";
import { hostElement, windows, windowsChanged } from "./shared.js";

/** A button in a toast, such as Undo. A press also closes the toast. */
export type ToastAction={label:string;run:()=>void};
export type Note={id:number;title:string;text?:string;tone?:Tone;time?:number;actions?:readonly ToastAction[]};
type Change=Partial<Omit<Note,"id">>;
let next=0;
let notes:readonly Note[]=[];
const listeners=new Set<()=>void>();
function publish(value:readonly Note[]) { notes=value; for (const fn of listeners) fn(); }

/** Use in client event handlers. A single stack per browser module. */
export function toast(title:string,options:Omit<Note,"id"|"title">={}) {
  const id=++next;
  publish([...notes,{...options,title,id}]);
  return id;
}
toast.close=(id?:number)=>publish(id===undefined ? [] : notes.filter(note=>note.id!==id));
toast.update=(id:number,change:Change)=>publish(notes.map(note=>note.id===id ? {...note,...change} : note));
toast.promise=async <T>(work:Promise<T>,say:{loading:string;done:string|((value:T)=>string);failed:string|((error:unknown)=>string)})=>{
  const id=toast(say.loading,{time:0});
  try {
    const value=await work;
    toast.update(id,{title:typeof say.done==="string" ? say.done : say.done(value),time:undefined,tone:"up"});
    return value;
  } catch (error) {
    toast.update(id,{title:typeof say.failed==="string" ? say.failed : say.failed(error),time:undefined,tone:"down"});
    throw error;
  }
};

@Component({selector:"kit-toast",changeDetection:ChangeDetectionStrategy.OnPush,imports:[KitButton,Icon],
  host:{"[attr.title]":"null",class:"kit-toast","[attr.role]":"tone==='down' ? 'alert' : 'status'"},
  template:`<span class="kit-dot" [attr.data-tone]="tone"></span><div><strong>{{title}}</strong>
    @if (text) {<p>{{text}}</p>}</div><ng-content/>
    <button kitButton look="icon" [attr.aria-label]="closeLabel" (click)="dismiss.emit()"><svg [kitIcon]="cross"/></button>`})
export class Toast {
  readonly cross=CloseIcon;
  @Input({required:true}) title!:string;
  @Input() tone:Tone="flat";
  @Input() text?:string;
  @Input() closeLabel="Close";
  @Output() readonly dismiss=new EventEmitter<void>();
}

@Component({selector:"kit-toaster",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Toast,KitButton],
  host:{class:"kit-toaster",popover:"manual",role:"region","[attr.aria-label]":"label","[attr.data-position]":"position",
    "(pointerenter)":"over=true; sync()","(pointerleave)":"over=false; sync()","(focusin)":"inside=true; sync()",
    "(focusout)":"inside=false; sync()","(document:visibilitychange)":"sync()"},
  template:`<div aria-live="polite" class="kit-toaster-list">@for (note of shown; track note.id) {
    <kit-toast [title]="note.title" [text]="note.text" [tone]="note.tone ?? 'flat'" [closeLabel]="closeLabel" (dismiss)="close(note.id)">@for (action of note.actions; track action.label) {<button kitButton look="quiet" (click)="act(note.id,action)">{{action.label}}</button>}</kit-toast>
  }</div>`})
export class Toaster {
  @Input() label="Notifications";
  @Input() closeLabel="Close";
  @Input() limit=4;
  @Input() time=5000;
  @Input() position:"top"|"top-start"|"top-end"|"bottom"|"bottom-start"|"bottom-end"="bottom-end";
  private readonly ref=inject(ChangeDetectorRef);
  private readonly host=hostElement();
  private readonly timers=new Map<Note,ReturnType<typeof setTimeout>>();
  shown:readonly Note[]=[];
  readonly close=toast.close;
  act(id:number,action:ToastAction) { action.run(); this.close(id); }
  over=false;
  inside=false;
  constructor() {
    afterNextRender(()=>{
      this.home=this.host.ownerDocument.createComment("");
      this.host.before(this.home);
      this.host.showPopover();
      listeners.add(this.sync); windowsChanged.add(this.raise);
      if (windows.length) this.raise();
      this.sync();
    });
  }
  private home?:Comment;
  /** Everything outside an open modal window can neither be pressed nor read out, so for that time the toasts live in the window. */
  private readonly raise=()=>{
    const place=windows.at(-1);
    if (this.host.parentNode===(place ?? this.home!.parentNode)) return;
    if (place) place.append(this.host); else this.home!.after(this.host);
    if (this.host.isConnected) this.host.showPopover();
  };
  readonly sync=()=>{
    this.shown=notes.slice(-this.limit);
    const paused=this.over || this.inside || this.host.ownerDocument.hidden;
    for (const [note,timer] of this.timers) {
      if (paused || !notes.includes(note)) { clearTimeout(timer); this.timers.delete(note); }
    }
    if (!paused) for (const note of notes) {
      const ms=note.time ?? this.time;
      if (ms>0 && !this.timers.has(note)) this.timers.set(note,setTimeout(()=>toast.close(note.id),ms));
    }
    if (!this.shown.length) { this.inside=false; this.over=false; }
    this.ref.markForCheck();
  };
  ngOnDestroy() {
    listeners.delete(this.sync); windowsChanged.delete(this.raise); this.home?.remove(); this.host.remove();
    for (const timer of this.timers.values()) clearTimeout(timer);
  }
}
