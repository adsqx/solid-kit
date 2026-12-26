import { NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy, Component, ContentChild, Directive, Input, TemplateRef, booleanAttribute, inject,
} from "@angular/core";
import { Table } from "./data.js";
import { type ItemContext, type Key } from "./each.js";

/**
 * Mark the template that creates one native tr per keyed record.
 * The directive's context guard derives the row type from the table's
 * `of` input, with no row coercion in strict Angular templates.
 */
@Directive({ selector: "ng-template[kitRankedRow]" })
export class RankedRow<T> {
  @Input({ required: true }) kitRankedRow!: readonly T[];
  readonly template = inject<TemplateRef<ItemContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(_directive: RankedRow<T>, _context: unknown): _context is ItemContext<T> {
    return true;
  }
}

/** Native keyed table for frequently reordered, non-windowed records. */
@Component({
  selector: "kit-ranked-table",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Table],
  host: { style: "display:block;min-width:0" },
  template: `
    <div kitTable [label]="label" [attr.data-ranked]="stack ? null : ''">
      <table [attr.data-stack]="stack ? '' : null">
        <ng-content select="caption[kitCaption]"/>
        <thead><ng-content select="[kitHead]"/></thead>
        <tbody>
          @if (row) {
            @for (item of of; track by(item); let index = $index) {
              <ng-container [ngTemplateOutlet]="row.template" [ngTemplateOutletContext]="{ $implicit: item, index }"/>
            } @empty {
              <ng-container [ngTemplateOutlet]="empty ?? null"/>
            }
          }
        </tbody>
      </table>
    </div>
  `,
})
export class RankedTable<T> {
  @Input({ required: true }) of: readonly T[] = [];
  @Input({ required: true }) by!: (item: T) => Key;
  @Input({ required: true }) label!: string;
  @Input({ transform: booleanAttribute }) stack = false;
  @ContentChild(RankedRow) protected row?: RankedRow<T>;
  @ContentChild("empty", { read: TemplateRef }) protected empty?: TemplateRef<unknown>;
}
