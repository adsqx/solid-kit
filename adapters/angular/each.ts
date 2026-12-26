import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, ContentChild, Input, TemplateRef } from "@angular/core";
import { hostElement } from "./shared.js";
import { viewport } from "./view.js";

export { createWindow } from "./view.js";

export type Key = string | number;
export interface ItemContext<T> { $implicit:T; index:number; }

@Component({selector:"kit-each",changeDetection:ChangeDetectionStrategy.OnPush,imports:[NgTemplateOutlet],
  template:`@for (item of of; track by(item); let index = $index) {
    <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{$implicit:item,index:index}"/>
  } @empty { {{fallback}} }`})
export class Each<T> {
  @Input({required:true}) of:readonly T[]=[];
  @Input({required:true}) by!:(item:T)=>Key;
  @Input() fallback?:string;
  @ContentChild(TemplateRef) row!:TemplateRef<ItemContext<T>>;
}

@Component({selector:"kit-virtual-list,[kitVirtualList]",changeDetection:ChangeDetectionStrategy.OnPush,imports:[NgTemplateOutlet],
  host:{class:"kit-window",role:"region",tabindex:"0","[attr.aria-label]":"label","[style.height]":"height"},
  template:`<ul class="kit-rows" [style.padding-top.px]="start*size" [style.padding-bottom.px]="(of.length-end)*size"
      [style.--kit-row-size]="size+'px'">
    @for (item of visible; track by(item); let i = $index) {
      <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{$implicit:item,index:start+i}"/>
    } @empty {<li>{{fallback}}</li>}
  </ul>`})
export class VirtualList<T> extends Each<T> {
  @Input({required:true}) size = 44;
  @Input({required:true}) label!: string;
  @Input() height?:string;
  private readonly box=hostElement();
  private readonly range=viewport(()=>this.box,()=>this.update());
  start=0;
  end=0;
  visible:readonly T[]=[];
  ngOnChanges() { this.update(true); }
  private update(force=false) {
    const [start,end]=this.range(this.of.length,this.size);
    if (!force && start===this.start && end===this.end) return false;
    this.start=start;
    this.end=end;
    this.visible=this.of.slice(start,end);
    return true;
  }
}
