import { ChangeDetectionStrategy, Component, Directive, ElementRef, EventEmitter, Input, Output, TemplateRef, ViewChild, booleanAttribute } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { Icon, SearchIcon } from "./icons.js";
import { Field, FieldState } from "./field.js";
import { Dialog } from "./dialog.js";
import { Popup } from "./popup.js";
import { uid, renderNow } from "./shared.js";

export type ListOption = {value:string; label:string; group?:string; disabled?:boolean};
export type ComboOption=ListOption;
export type CommandItem=ListOption & {keys?:string; words?:string; onSelect?:()=>void};
export const normalized = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase().replaceAll("ł", "l");
function fit(name: string, query: string) {
  const at = name.indexOf(query);
  if (at >= 0) return at === 0 || name[at - 1] === " " ? 3 : 2;
  let from = 0;
  for (const letter of query) { from = name.indexOf(letter, from) + 1; if (!from) return 0; }
  return 1;
}

@Directive()
abstract class Options<T extends CommandItem> extends FieldState {
  @Input() placeholder="";
  @Input() noResults="No results";
  @Input({transform:booleanAttribute}) loading=false;
  /** Draws what is in an option instead of its label: `<ng-template let-item>`. */
  @Input() itemTemplate?:TemplateRef<{$implicit:T}>;
  @Output() readonly query=new EventEmitter<string>();
  @ViewChild("control") control!:ElementRef<HTMLInputElement | HTMLButtonElement>;
  readonly listId=uid();
  active=-1;
  private found:readonly T[]=[];
  /** The same options by their groups, each where its first option is. `from` is the place of the first one in `choices`. */
  sections:readonly {name:string;items:readonly T[];from:number}[]=[];
  get choices() { return this.found; }
  set choices(options:readonly T[]) {
    const groups=new Map<string,T[]>();
    for (const option of options) { const name=option.group ?? "", own=groups.get(name); if (own) own.push(option); else groups.set(name,[option]); }
    let from=0;
    this.sections=[...groups].map(([name,items])=>{ const section={name,items,from}; from+=items.length; return section; });
    this.found=groups.size<2 ? options : this.sections.flatMap(section=>section.items);
  }
  text="";
  open=false;
  abstract choose(option:T):void;
  abstract edit(text:string):void;
  abstract has(value:string):boolean;
  abstract get many():boolean;
  protected activate(step:number) {
    const n=this.choices.length;
    let at=this.active<0 && step<0 ? 0 : this.active;
    for (let count=0;count<n;count++) {
      at=(at+step+n)%n;
      if (!this.choices[at]!.disabled) { this.move(at); return; }
    }
    this.active=-1;
  }
  protected move(index:number) {
    this.active=index;
    requestAnimationFrame(()=>document.getElementById(this.listId+"-"+this.active)?.scrollIntoView({block:"nearest"}));
  }
}

const list=`<div [id]="listId" class="kit-choice-list" role="listbox" [attr.aria-label]="label" [attr.aria-multiselectable]="many || null"
   (mousedown)="$event.preventDefault()">
   @for (section of sections; track section.name) {<div [attr.role]="section.name ? 'group' : 'none'" [attr.aria-label]="section.name || null">
     @if (section.name) {<div class="kit-choice-label" aria-hidden="true">{{section.name}}</div>}
     @for (item of section.items; track item.value; let at=$index) {
     <div role="option" class="kit-choice-item" [id]="listId+'-'+(section.from+at)" [attr.aria-selected]="has(item.value)"
       [attr.data-active]="active===section.from+at || null" [attr.aria-disabled]="item.disabled || null" (click)="!item.disabled && choose(item)">
       @if (itemTemplate) {<ng-container *ngTemplateOutlet="itemTemplate; context: {$implicit: item}"/>} @else {<span>{{item.label}}</span>@if (item.keys) {<kbd class="kit-kbd">{{item.keys}}</kbd>}}
     </div>
     }</div>
   } @empty {<div class="kit-choice-empty" role="status">{{loading ? '…' : noResults}}</div>}
 </div>`;
const control=` #control role="combobox" [id]="controlId" [disabled]="disabled" [attr.aria-expanded]="open" [attr.aria-required]="required"
  [attr.aria-controls]="open ? listId : null" [attr.aria-activedescendant]="open && active>=0 ? listId+'-'+active : null"
  [attr.aria-describedby]="description" [attr.aria-invalid]="error ? true : null" (keydown)="key($event)"`;
const picker=`<div #frame><kit-field [label]="label" [hint]="hint" [error]="error" [controlId]="controlId" [bare]="bare">
  @if (typing) {
    @if (many) {
      @for (item of picked; track item.value) {
        <span class="kit-chip kit-badge">{{item.label}}<button type="button" [disabled]="disabled"
          [attr.aria-label]="'Remove '+item.label" (click)="choose(item)">×</button></span>
      }
    }
    <input type="text" autocomplete="off" aria-autocomplete="list" class="kit-combobox-input" `+control+`
      [value]="open ? text : many ? '' : words" [attr.placeholder]="many && picked.length ? null : placeholder || null"
      (click)="show()" (input)="edit(control.value)">
  } @else {
    <button class="kit-select-button" type="button" aria-haspopup="listbox" `+control+` (click)="open ? close() : show()">
      <span [class.kit-placeholder]="!words">{{words || placeholder}}</span>
    </button>
  }
  @if (name) { @for (v of values; track v) {<input type="hidden" [name]="name" [value]="v" [disabled]="disabled">} }
  @if (required && !disabled && !values.length) {
    <input class="kit-must" required aria-hidden="true" tabindex="-1" (invalid)="control.nativeElement.focus()">
  }
  @if (clear.observed && values.length && !disabled) {
    <button type="button" [attr.aria-label]="clearLabel" class="kit-button kit-field-clear" data-look="icon"
      (click)="clear.emit(); control.nativeElement.focus()">×</button>
  }
</kit-field></div>
<div #panel [kitPopup]="frame" class="kit-popover-panel kit-card kit-choice-popup" data-tone="raised"
  (visibleChange)="visibility($event)">
  @if (open) { `+list+` }
</div>`;
type Selection=string | null | undefined | readonly string[];
@Component({selector:"kit-select",imports:[Field,Popup,NgTemplateOutlet],changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-choice-root kit-select"},template:picker})
export class Select<T extends CommandItem,V extends Selection=string> extends Options<T> {
  private readonly fresh=renderNow();
  readonly typing:boolean=false;
  @Input() options:readonly T[]=[];
  @Input() filter?:(option:T,query:string)=>boolean;
  @Input() name?:string;
  @Input() clearLabel="Clear";
  @Input() value?:V;
  @Input({transform:booleanAttribute}) disabled=false;
  @Input({transform:booleanAttribute}) required=false;
  @Output() readonly valueChange=new EventEmitter<V extends readonly string[] ? string[] : string>();
  @Output() readonly pickedOption=new EventEmitter<T>();
  @Output() readonly clear=new EventEmitter<void>();
  @ViewChild("panel") private panel!:ElementRef<HTMLElement>;
  values:readonly string[]=[];
  picked:T[]=[];
  words="";
  private typed="";
  private typedAt=0;
  private editing=false;
  private normalizedNames?:string[];
  get many() { return Array.isArray(this.value); }
  has(value:string) { return this.values.includes(value); }
  ngOnChanges() {
    this.normalizedNames=undefined;
    this.values=typeof this.value==="string" ? [this.value] : this.value ?? [];
    const wanted=new Set(this.values), found=new Map(this.picked.map(o=>[o.value,o]));
    if (wanted.size) for (const o of this.options) if (wanted.has(o.value)) found.set(o.value,o);
    this.picked=this.values.flatMap(key=>found.get(key) ?? []);
    this.words=this.picked.map(o=>o.label).join(", ");
    if (this.open && this.disabled) this.close();
    if (this.open) this.update();
  }
  show() {
    if (this.disabled || this.open) return;
    this.open=true;
    this.text=this.many ? "" : this.words;
    this.update();
    this.panel.nativeElement.showPopover();
  }
  close() {
    this.panel.nativeElement.hidePopover();
    this.visibility(false);
  }
  visibility(open:boolean) {
    this.open=open;
    if (open) return;
    this.active=-1; this.text="";
    if (this.editing) this.query.emit("");
    this.editing=false;
  }
  edit(text:string) {
    this.show();
    this.editing=true;
    this.text=text;
    this.query.emit(text);
    this.update();
  }
  private update() {
    if (!this.editing || (!this.filter && this.query.observed)) this.choices=this.options;
    else {
      this.normalizedNames ??= this.options.map(o=>normalized(o.label));
      const q=normalized(this.text);
      this.choices=this.options.filter((o,i)=>this.filter ? this.filter(o,this.text) : this.normalizedNames![i]!.includes(q));
    }
    this.active=this.typing ? -1 : this.choices.findIndex(o=>this.has(o.value) && !o.disabled);
    if (this.active>=0) this.move(this.active);
  }
  choose(option:T) {
    this.fresh();
    if (this.disabled) return;
    const value=option.value;
    const next=this.many ? (this.has(value) ? this.values.filter(v=>v!==value) : [...this.values,value]) : value;
    this.valueChange.emit(next as V extends readonly string[] ? string[] : string);
    this.pickedOption.emit(option);
    if (this.many) {
      if (this.editing) this.query.emit("");
      this.text=""; this.editing=false; this.choices=this.options;
    } else this.close();
    this.control.nativeElement.focus({preventScroll:true});
  }
  key(event:KeyboardEvent) {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    this.fresh();
    const key=event.key, current=this.choices[this.active];
    if (key==="Tab") { if (this.open) this.close(); return; }
    if (key==="ArrowDown" || key==="ArrowUp") {
      const was=this.open;
      this.show();
      if (was || this.typing || this.active<0) this.activate(key==="ArrowDown" ? 1 : -1);
    } else if (key==="Enter" || (key===" " && !this.typing)) {
      if (!this.open) this.show(); else if (current) this.choose(current); else this.close();
    } else if (key==="Backspace" && this.typing && this.many && !this.text && this.picked.length) {
      this.choose(this.picked.at(-1)!);
    } else if (!this.typing && this.open && (key==="Home" || key==="End")) {
      this.active=-1; this.activate(key==="Home" ? 1 : -1);
    } else if (!this.typing && key.length===1) {
      this.show();
      this.typed=event.timeStamp-this.typedAt>600 ? key : this.typed+key;
      this.typedAt=event.timeStamp;
      const repeat=[...this.typed].every(c=>c===key), q=normalized(repeat ? key : this.typed);
      for (let i=0;i<this.choices.length;i++) {
        const at=(i+(repeat ? this.active+1 : 0))%this.choices.length, item=this.choices[at]!;
        if (!item.disabled && normalized(item.label).startsWith(q)) { this.move(at); break; }
      }
    } else return;
    event.preventDefault();
  }
}

@Component({selector:"kit-combobox",imports:[Field,Popup,NgTemplateOutlet],changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-choice-root kit-combobox"},template:picker})
export class Combobox<T extends CommandItem,V extends Selection=string> extends Select<T,V> { override readonly typing=true; }

@Component({selector:"kit-command",imports:[Icon,NgTemplateOutlet],changeDetection:ChangeDetectionStrategy.OnPush,host:{class:"kit-command"},
  template:`<div class="kit-field-box"><span class="kit-field-icon"><svg [kitIcon]="searchIcon"/></span><input #control type="text" role="combobox" aria-expanded="true" [attr.aria-controls]="listId"
    [attr.aria-label]="label" [attr.autofocus]="autofocus ? '' : null" [placeholder]="placeholder || label" [value]="text"
    [attr.aria-activedescendant]="active>=0 ? listId+'-'+active : null" autocomplete="off" spellcheck="false" aria-autocomplete="list"
    (input)="edit(control.value)" (keydown)="key($event)"></div>`+list+`<ng-content/>`})
export class Command extends Options<CommandItem> {
  private readonly fresh=renderNow();
  readonly searchIcon=SearchIcon;
  @Input() items:readonly CommandItem[]=[];
  @Input({transform:booleanAttribute}) autofocus=false;
  /** `items` are already the answer to what was typed. On by itself when `(query)` is listened to. */
  @Input() remote?:boolean;
  @Output() readonly picked=new EventEmitter<CommandItem>();
  get many() { return false; }
  has(_value:string) { return false; }
  choose(option:CommandItem) { this.picked.emit(option); option.onSelect?.(); }
  ngOnChanges() { this.update(); }
  edit(text:string) { this.text=text; this.query.emit(text); this.update(); }
  private update() {
    const q=normalized(this.text.trim());
    this.choices=!q || (this.remote ?? this.query.observed) ? this.items : this.items
      .map(item=>({item,score:fit(normalized(item.label+" "+(item.words ?? "")),q)}))
      .filter(o=>o.score).sort((a,b)=>b.score-a.score).map(o=>o.item);
    this.active=this.choices.findIndex(o=>!o.disabled);
  }
  key(event:KeyboardEvent) {
    if (event.isComposing || event.defaultPrevented) return;
    this.fresh();
    if (event.key==="ArrowUp" || event.key==="ArrowDown") this.activate(event.key==="ArrowUp" ? -1 : 1);
    else if (event.key==="Enter" && this.active>=0) this.choose(this.choices[this.active]!);
    else return;
    event.preventDefault();
  }
}

@Component({selector:"kit-command-dialog",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Command,Dialog],
  template:`<kit-dialog [title]="label" [open]="open" outside (openChange)="openChange.emit($event)">
    @if (open) {<kit-command [label]="label" [items]="items" [placeholder]="placeholder" [noResults]="noResults" [loading]="loading" [itemTemplate]="itemTemplate" [remote]="query.observed" autofocus
      (query)="query.emit($event)" (picked)="openChange.emit(false); picked.emit($event)"><ng-content/></kit-command>}
  </kit-dialog>`})
export class CommandDialog {
  @Input({required:true}) label!:string;
  @Input() items:readonly CommandItem[]=[];
  @Input({transform:booleanAttribute}) open=false;
  @Output() readonly openChange=new EventEmitter<boolean>();
  @Output() readonly picked=new EventEmitter<CommandItem>();
  @Input() placeholder="";
  @Input() noResults="No results";
  @Input({transform:booleanAttribute}) loading=false;
  @Input() itemTemplate?:TemplateRef<{$implicit:CommandItem}>;
  /** Listen to it to ask a server for `items`: what it answers is shown as it is. */
  @Output() readonly query=new EventEmitter<string>();
}
