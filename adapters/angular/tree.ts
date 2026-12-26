import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, Output, TemplateRef, inject } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { treeChoice, treeKey, treeRows, typeAhead, type TreeItem, type TreeRow } from "../../src/tree-model.js";
import { ChevronIcon, Icon } from "./icons.js";
import { hostElement, renderNow } from "./shared.js";
import { viewport } from "./view.js";

export type { TreeItem } from "../../src/tree-model.js";

@Component({selector:"kit-tree",imports:[Icon,NgTemplateOutlet],changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-tree",role:"tree","[attr.aria-label]":"label","[attr.aria-multiselectable]":"many ? true : null","[attr.data-window]":"height ? '' : null",
    "[style.height]":"height","[style.--kit-row-size]":"height ? rowHeight+'px' : null","(keydown)":"keys($event)","(click)":"click($event)","(dblclick)":"double($event)","(focusin)":"focused($event)"},
  template:`<div role="none" [style.padding-top.px]="start*rowHeight" [style.padding-bottom.px]="height ? (rows.length-end)*rowHeight : 0">
    @for (row of shown; track row.item.id) {
      <div role="treeitem" class="kit-choice-item kit-tree-row" [attr.data-id]="row.item.id" [attr.aria-level]="row.level" [attr.aria-posinset]="row.position" [attr.aria-setsize]="row.size"
        [attr.aria-expanded]="row.open ?? null" [attr.aria-selected]="chosen.has(row.item.id)" [attr.aria-disabled]="row.item.disabled || null" [attr.tabindex]="stop===row.item.id ? 0 : -1" [style.--kit-level]="row.level">
        <i class="kit-tree-twist" aria-hidden="true">@if (row.open !== undefined) {<svg [kitIcon]="chevron"/>}</i>
        <span class="kit-tree-label">@if (itemTemplate) {<ng-container *ngTemplateOutlet="itemTemplate; context: {$implicit: row.item}"/>} @else {{{row.item.label}}}</span>
      </div>
    } @empty {<div class="kit-tree-empty" role="none">{{empty}}</div>}
  </div>`})
export class Tree<T extends TreeItem, S extends string | readonly string[] = string> {
  private readonly fresh=renderNow();
  @Input({required:true}) label!:string;
  @Input({required:true}) items:readonly T[]=[];
  /** A list of ids allows several at once. Leave it out and the tree keeps its own single choice. */
  @Input() selected?:S;
  /** Ids of the open branches. */
  @Input() expanded?:readonly string[];
  @Input() defaultExpanded?:readonly string[];
  /** Draws a row instead of its label: `let-item`. Buttons in it do not choose the row. */
  @Input() itemTemplate?:TemplateRef<{$implicit:T}>;
  /** Height of the box: then only the rows in view are in the page, `rowHeight` pixels each. */
  @Input() height?:string;
  @Input() rowHeight=32;
  @Input() empty="Nothing here";
  @Output() readonly selectedChange=new EventEmitter<S extends readonly string[] ? string[] : string>();
  @Output() readonly expandedChange=new EventEmitter<string[]>();
  /** Enter or a double click. */
  @Output() readonly activate=new EventEmitter<T>();

  readonly chevron=ChevronIcon;
  rows:TreeRow<T>[]=[];
  shown:readonly TreeRow<T>[]=[];
  chosen:ReadonlySet<string>=new Set();
  start=0;
  end=0;
  private local?:readonly string[];
  private mine?:string;
  private active?:string;
  private anchor?:string;
  /** What was last told to the owner and is not yet rendered: a double click comes before a render. */
  private told?:readonly string[];
  private typed="";
  private typedAt=0;
  private readonly box=hostElement();
  private readonly ref=inject(ChangeDetectorRef);
  private readonly range=viewport(()=>this.box,()=>!!this.height && this.window());

  get many() { return Array.isArray(this.selected); }
  /** The row that Tab reaches: the last one used, else the chosen one, else the first. */
  get stop() { return (this.shown.find(row=>row.item.id===this.active) ?? this.shown.find(row=>this.chosen.has(row.item.id)) ?? this.shown[0])?.item.id; }
  private get open() { return new Set(this.expanded ?? this.local ?? this.defaultExpanded ?? []); }
  ngOnChanges() { this.build(); }
  ngDoCheck() { this.told=undefined; }
  private build() {
    this.rows=treeRows(this.items,this.open);
    const now:string | readonly string[] | undefined=this.selected ?? this.mine;
    this.chosen=new Set(typeof now==="string" ? [now] : now ?? []);
    this.window(true);
  }
  private window(force=false) {
    const [start,end]=this.height ? this.range(this.rows.length,this.rowHeight) : [0,this.rows.length];
    if (!force && start===this.start && end===this.end) return false;
    this.start=start; this.end=end;
    this.shown=this.height ? this.rows.slice(start,end) : this.rows;
    return true;
  }
  private expand(ids:readonly string[],on:boolean) {
    const next=this.open;
    for (const id of ids) on ? next.add(id) : next.delete(id);
    this.local=[...next];
    this.expandedChange.emit([...next]);
    this.build();
  }
  private choose(row:TreeRow<T>,how:{toggle?:boolean;range?:boolean}) {
    if (row.item.disabled) return;
    const next=treeChoice(this.rows,this.told ?? [...this.chosen],row.item.id,this.anchor,this.many ? how : {});
    if (!how.range) this.anchor=row.item.id;
    if (!next) return;
    this.told=next;
    if (!this.many) { this.mine=next[0]; if (this.selected===undefined) this.build(); }
    this.tell(this.many ? next : next[0]!);
  }
  private tell(selected:string | string[]) { (this.selectedChange as EventEmitter<unknown>).emit(selected); }
  private find(id:string) { return this.box.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`); }
  private seek(id:string,frames:number) { requestAnimationFrame(()=>{ const node=this.find(id); if (node) node.focus({preventScroll:true}); else if (frames) this.seek(id,frames-1); }); }
  private go(index:number) {
    const row=this.rows[index];
    if (!row) return;
    this.active=row.item.id; this.ref.markForCheck();
    const node=this.find(row.item.id);
    if (node) { node.focus(); return; }
    // Out of the window: scroll there and wait for the row.
    this.box.scrollTop=index*this.rowHeight-this.box.clientHeight/2;
    this.seek(row.item.id,10);
  }
  private rowOf(target:EventTarget | null) {
    const node=(target as Element).closest<HTMLElement>("[role=treeitem]"), id=node?.dataset["id"];
    return {node,row:this.rows.find(row=>row.item.id===id)};
  }
  focused(event:FocusEvent) { const {row}=this.rowOf(event.target); if (row) this.active=row.item.id; }
  click(event:MouseEvent) {
    this.fresh();
    const target=event.target as Element, {node,row}=this.rowOf(target);
    if (!node || !row || target.closest("button,a,input,select,textarea,label")) return;
    if (target.closest(".kit-tree-twist") && row.open!==undefined) { this.expand([row.item.id],!row.open); return; }
    this.active=row.item.id; node.focus({preventScroll:true});
    this.choose(row,{toggle:event.ctrlKey || event.metaKey,range:event.shiftKey});
  }
  double(event:MouseEvent) {
    this.fresh();
    const target=event.target as Element, {row}=this.rowOf(target);
    if (!row || target.closest("button,a,input,select,textarea,.kit-tree-twist")) return;
    if (row.open!==undefined) this.expand([row.item.id],!row.open);
    this.activate.emit(row.item);
  }
  keys(event:KeyboardEvent) {
    const node=event.target as HTMLElement;
    if (event.defaultPrevented || event.isComposing || event.altKey || node.getAttribute("role")!=="treeitem") return;
    this.fresh();
    const rows=this.rows, at=rows.findIndex(row=>row.item.id===node.dataset["id"]), command=event.ctrlKey || event.metaKey;
    if (command && event.key.toLowerCase()==="a" && this.many) {
      event.preventDefault();
      this.tell(rows.filter(row=>!row.item.disabled).map(row=>row.item.id));
      return;
    }
    if (command) return;
    const move=treeKey(rows,at,event.key,getComputedStyle(this.box).direction==="rtl");
    if (move) {
      event.preventDefault();
      const row=rows[at]!;
      if (move.open) this.expand(move.open,true);
      if (move.close!==undefined) this.expand([move.close],false);
      if (move.choose) this.choose(row,{toggle:event.key===" ",range:event.shiftKey});
      if (move.activate) this.activate.emit(row.item);
      if (move.to!==undefined) {
        this.anchor??=row.item.id;
        this.go(move.to);
        if (event.shiftKey && this.many) this.choose(this.rows[move.to]!,{range:true});
      }
    } else if (event.key.length===1) {
      this.typed=event.timeStamp-this.typedAt>600 ? event.key : this.typed+event.key; this.typedAt=event.timeStamp;
      const found=typeAhead(rows,at,this.typed);
      if (found!==undefined) { event.preventDefault(); this.go(found); }
    }
  }
}
