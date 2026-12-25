import { ChangeDetectionStrategy, Component, Input, booleanAttribute } from "@angular/core";
import { trackShape, type TrackPoint, type TrackShape } from "../../src/track-model.js";

export type { TrackPoint } from "../../src/track-model.js";
/** `route`: a bed, a line, the start and a light that runs. `line`: only the line, for a small picture. Without a `label` it is an ornament. */
@Component({selector:"svg[kitTrack]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-track","[attr.data-look]":"look","[attr.viewBox]":"shape.box","[attr.role]":"label ? 'img' : null","[attr.aria-label]":"label","[attr.aria-hidden]":"label ? null : true"},
  template:`@if (look === "route") {<svg:path class="kit-track-bed" [attr.d]="shape.path"/>}<svg:path class="kit-track-line" pathLength="1" [attr.d]="shape.path"/>
    @if (look === "route") {<svg:path class="kit-track-start" d="M0-3.6V3.6M2.6-1.8L4.8 0L2.6 1.8" [attr.transform]="'translate(' + shape.start[0] + ' ' + shape.start[1] + ') rotate(' + shape.turn + ')'"/>
      @for (r of dots; track r) {<svg:circle class="kit-track-run" [attr.r]="r" [style.offset-path]="way"/>}}`})
export class Track {
  readonly dots = [1.5, 1.3, 1.1, .9];
  @Input({required:true}) points: readonly TrackPoint[] = [];
  @Input({transform:booleanAttribute}) closed = false;
  @Input({transform:booleanAttribute}) straight = false;
  @Input() look: "route" | "line" = "route";
  @Input() label?: string;
  shape: TrackShape = trackShape([]);
  way = "";
  ngOnChanges() { this.shape = trackShape(this.points, this.closed, this.straight); this.way = `path("${this.shape.path}")`; }
}
