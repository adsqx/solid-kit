import { ChangeDetectionStrategy, Component, Input } from "@angular/core";
import { KitLink } from "./primitives.js";

@Component({selector:"kit-breadcrumb,nav[kitBreadcrumb]",changeDetection:ChangeDetectionStrategy.OnPush,imports:[KitLink],
  host:{class:"kit-crumbs",role:"navigation","[attr.aria-label]":"label"},
  template:`<ol>@for (item of items; track $index) {
    <li>@if (item.href && !$last) {<a kitLink [href]="item.href">{{item.label}}</a>}
        @else {<span [attr.aria-current]="$last ? 'page' : null">{{item.label}}</span>}</li>
  }</ol>`})
export class Breadcrumb {
  @Input() label="Breadcrumb";
  @Input({required:true}) items:readonly {label:string;href?:string}[]=[];
}
