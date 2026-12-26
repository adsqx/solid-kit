import { sortRows as orderRows } from "../../src/sort.js";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Injector, Input, Output, TemplateRef, ViewChild, afterNextRender, booleanAttribute, inject, type SimpleChanges } from "@angular/core";
import { BackIcon, ChevronIcon, Icon, NextIcon } from "./icons.js";
import { Empty, KitButton, Wait, type Text } from "./primitives.js";
import { Table } from "./data.js";
import { type ItemContext, type Key } from "./each.js";
import { viewport } from "./view.js";
import { renderNow } from "./shared.js";

@Component({selector:"kit-pagination,nav[kitPagination]",changeDetection:ChangeDetectionStrategy.OnPush,imports:[KitButton,Icon],
  host:{class:"kit-pages",role:"navigation","[attr.aria-label]":"label"},
  template:`<button kitButton look="quiet" [attr.aria-label]="backLabel" [attr.aria-disabled]="page <= 1 || null" (click)="step(-1)"><svg [kitIcon]="backGlyph"/></button>
    @for (n of numbers; track n) {
      @if (n < 1) {<span aria-hidden="true">…</span>}
      @else if (href) {<a class="kit-button" data-look="quiet" [attr.aria-current]="n===page ? 'page' : null" [href]="href(n)" (click)="go(n)">{{n}}</a>}
      @else {<button kitButton look="quiet" [attr.aria-current]="n===page ? 'page' : null" (click)="go(n)">{{n}}</button>}
    }
    <button kitButton look="quiet" [attr.aria-label]="nextLabel" [attr.aria-disabled]="page >= pages || null" (click)="step(1)"><svg [kitIcon]="nextGlyph"/></button>`})
export class Pagination {
  private readonly fresh=renderNow();
  readonly backGlyph=BackIcon;
  readonly nextGlyph=NextIcon;
  @Input() page = 1;
  @Input({required:true}) pages = 1;
  @Input() label = "Pages";
  @Input() backLabel = "Previous page";
  @Input() nextLabel = "Next page";
  @Input() around = 1;
  @Input() href?: (n:number)=>string;
  @Output() readonly pageChange = new EventEmitter<number>();
  numbers: number[] = [];
  protected step(by:number) { this.fresh(); this.go(this.page+by); }
  go(page:number) { if (page>=1 && page<=this.pages) this.pageChange.emit(page); }
  ngOnChanges() {
    const last=this.pages, near=this.around, start=Math.max(2,Math.min(this.page-near,last-2*near-2));
    const end=Math.min(last-1,Math.max(this.page+near,2*near+3)), list=[1];
    if (start>2) list.push(start===3 ? 2 : -1);
    for (let i=start;i<=end;i++) list.push(i);
    if (end<last-1) list.push(end===last-2 ? last-1 : -2);
    if (last>1) list.push(last);
    this.numbers=list;
  }
}

export type Column<T> = {
  id:string; head:string; label?:string; width?:string; align?:"start" | "end";
  cell: (row:T)=>Text | null | undefined;
  sort?: (row:T)=>Text | null | undefined;
  template?:TemplateRef<ItemContext<T>>;
  tone?: (row:T)=>string | undefined;
};
export type Sort = {id:string; down?:boolean};
export function sortRows<T>(rows:readonly T[],columns:readonly Column<T>[],sort?:Sort):readonly T[] {
  const read=sort && columns.find(col=>col.id===sort.id)?.sort;
  return read ? orderRows(rows,read,sort.down) : rows;
}

@Component({selector:"kit-data-table", changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[Table,Empty,Wait,Icon,Pagination,NgTemplateOutlet],
  template:`<div #box kitTable [label]="label" class="kit-data" [attr.data-window]="height ? '' : null"
    [style.max-height]="height" [style.--kit-row-size]="rowHeight+'px'">
    <table [attr.data-stack]="stack && !height || null" [attr.aria-rowcount]="height || pageSize ? rows.length+1 : null" [attr.aria-busy]="loading || null">
      <thead><tr [attr.aria-rowindex]="height || pageSize ? 1 : null">
        @if (selected) {
          <th class="kit-data-pick"><label class="kit-option"><input class="kit-check" type="checkbox" [attr.aria-label]="allLabel" [checked]="all" [indeterminate]="partial" (change)="choose($event)"></label></th>
        }
        @for (col of visibleColumns; track col.id; let i = $index) {
          <th scope="col" [attr.data-left]="left(col,i)" [style.width]="col.width" [attr.aria-label]="col.label"
            [attr.aria-sort]="!col.sort ? null : sort?.id !== col.id ? 'none' : sort?.down ? 'descending' : 'ascending'">
            @if (col.sort) {<button type="button" class="kit-data-sort" (click)="turn(col)">{{col.head}}<svg [kitIcon]="chevron"/></button>}
            @else { {{col.head}} }
          </th>
        }
      </tr></thead>
      <tbody>
        @if (height && start) {<tr class="kit-table-gap" aria-hidden="true" [style.height.px]="start*rowHeight"></tr>}
        @for (row of shown; track by(row); let index = $index) {
          <tr [attr.aria-rowindex]="height || pageSize ? start+index+2 : null" [attr.aria-selected]="selected?.has(by(row))">
            @if (selected) {<td class="kit-data-pick"><label class="kit-option"><input class="kit-check" type="checkbox"
              [attr.aria-label]="selectLabel ? selectLabel(row) : 'Row ' + by(row)" [checked]="selected.has(by(row))" (change)="choose($event,by(row))"></label></td>}
            @for (col of visibleColumns; track col.id; let i = $index) {
              <td [attr.data-label]="stack ? col.label ?? col.head : null" [attr.data-left]="left(col,i)" [attr.data-tone]="col.tone?.(row)">
                @if (col.template) {
                  <ng-container [ngTemplateOutlet]="col.template" [ngTemplateOutletContext]="{$implicit:row,index:start+index}"/>
                } @else { {{col.cell(row)}} }
              </td>
            }
          </tr>
        } @empty {
          <tr><td class="kit-data-empty" [attr.colspan]="visibleColumns.length+(selected ? 1 : 0)">
            @if (loading) {<kit-wait/>} @else {<kit-empty [title]="empty"/>}
          </td></tr>
        }
        @if (height && end < rows.length) {<tr class="kit-table-gap" aria-hidden="true" [style.height.px]="(rows.length-end)*rowHeight"></tr>}
      </tbody>
    </table>
  </div>
  @if (pages>1) {<kit-pagination [page]="page" [pages]="pages" (pageChange)="setPage($event)"/>}`})
export class DataTable<T> {
  private readonly fresh=renderNow();
  @Input({required:true}) rows:readonly T[]=[];
  @Input({required:true}) columns:readonly Column<T>[]=[];
  @Input({required:true}) by!:(row:T)=>Key;
  @Input({required:true}) label!:string;
  @Input() hidden:readonly string[]=[];
  @Input() sort?:Sort;
  @Input() selected?:ReadonlySet<Key>;
  @Input() selectLabel?:(row:T)=>string;
  @Input() allLabel="All rows";
  @Input() empty="No rows";
  @Input() height?:string;
  @Input() rowHeight=44;
  @Input() pageSize?:number;
  @Input({transform:booleanAttribute}) stack=false;
  @Input({transform:booleanAttribute}) loading=false;
  @Output() readonly selectedChange=new EventEmitter<Set<Key>>();
  @Output() readonly sortChange=new EventEmitter<Sort|undefined>();
  @ViewChild("box",{static:true}) private box!:ElementRef<HTMLElement>;
  readonly chevron=ChevronIcon;
  visibleColumns:readonly Column<T>[]=[];
  private sorted:readonly T[]=[];
  private readonly injector=inject(Injector);
  private readonly range=viewport(()=>this.box.nativeElement,()=>!!this.height && this.update());
  shown:readonly T[]=[];
  all=false;
  partial=false;
  start=0;
  end=0;
  page=1;
  pages=1;
  ngOnChanges(changes:SimpleChanges) {
    if (changes["columns"] || changes["hidden"]) this.visibleColumns=this.columns.filter(c=>!this.hidden.includes(c.id));
    if (changes["columns"] || changes["rows"] || changes["sort"]) this.sorted=sortRows(this.rows,this.columns,this.sort);
    if (this.selected && (changes["selected"] || changes["rows"] || changes["by"])) {
      let count=0;
      for (const row of this.rows) if (this.selected.has(this.by(row))) count++;
      this.all=count>0 && count===this.rows.length;
      this.partial=count>0 && !this.all;
    }
    this.pages=!this.height && this.pageSize ? Math.max(1,Math.ceil(this.rows.length/this.pageSize)) : 1;
    this.page=Math.min(this.page,this.pages);
    this.update(true);
  }
  left(col:Column<T>,i:number) { return (col.align ?? (i ? "end" : "start"))==="start" ? "" : null; }
  setPage(page:number) { this.page=page; this.update(true); }
  turn(col:Column<T>) {
    this.fresh();
    const next=this.sort?.id!==col.id ? {id:col.id} : this.sort.down ? undefined : {id:col.id,down:true};
    if (!this.sortChange.observed) {
      this.sort=next;
      this.sorted=sortRows(this.rows,this.columns,next);
      this.update(true);
    }
    this.sortChange.emit(next);
  }
  choose(event:Event,key?:Key) {
    const input=event.target as HTMLInputElement, on=input.checked; // read before the render, which may write the box
    this.fresh();
    const next=new Set(this.selected);
    const toggle=(id:Key)=>on ? next.add(id) : next.delete(id);
    if (key===undefined) for (const row of this.rows) toggle(this.by(row)); else toggle(key);
    this.selectedChange.emit(next);
    afterNextRender(()=>{
      input.checked=key===undefined ? this.all : !!this.selected?.has(key);
      if (key===undefined) input.indeterminate=this.partial;
    },{injector:this.injector});
  }
  private update(force=false) {
    const count=this.sorted.length;
    const [start,end]=this.height ? this.range(count,this.rowHeight)
      : this.pageSize ? [(this.page-1)*this.pageSize, Math.min(count,this.page*this.pageSize)] : [0,count];
    if (!force && start===this.start && end===this.end) return false;
    this.start=start;
    this.end=end;
    this.shown=start===0 && end===count ? this.sorted : this.sorted.slice(start,end);
    return true;
  }
}
