import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, Input, NgZone, afterNextRender, booleanAttribute, inject } from "@angular/core";
import { stamps } from "../../src/time.js";
import { clamp, hostElement, uid } from "./shared.js";
import type { Tone } from "./primitives.js";

@Component({selector:"kit-sparkline,[kitSparkline]", changeDetection: ChangeDetectionStrategy.OnPush,
  host:{class:"kit-spark","[attr.role]":"said ? 'img' : null","[attr.aria-label]":"said",
    "[attr.aria-hidden]":"said ? null : true","[attr.data-tone]":"tone"},
  template:`<svg viewBox="0 0 100 24" preserveAspectRatio="none"><path [attr.d]="path"/></svg>`})
export class Sparkline {
  @Input() tone: Tone = "flat";
  @Input() label?: string;
  @Input("aria-label") ariaLabel?: string;
  get said() { return this.label ?? this.ariaLabel; }
  @Input({required:true}) set values(values: readonly number[]) {
    let low = Infinity, high = -Infinity;
    for (const n of values) {
      if (n < low) low = n;
      if (n > high) high = n;
    }
    const dx = 100 / Math.max(1, values.length - 1), dy = 20 / (high - low || 1);
    let path = "";
    for (let i=0; i<values.length; i++) {
      path += (i ? "L" : "M") + (i*dx).toFixed(1) + " " + (22-(values[i]!-low)*dy).toFixed(1);
    }
    this.path = path;
  }
  path = "";
}

export type Share = { label: string; value: number; color: string };
const spoke = (inner: number, step: number, keep: (i: number) => boolean) => Array.from({ length: 360 / step }, (_, i) => i).filter(keep).map(i => {
  const a = i * step * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return `M${(inner * c).toFixed(2)} ${(inner * s).toFixed(2)}L${(98 * c).toFixed(2)} ${(98 * s).toFixed(2)}`;
}).join("");
const fine = /*#__PURE__*/ spoke(95.6, 5, i => i % 6 !== 0), major = /*#__PURE__*/ spoke(92.4, 5, i => i % 6 === 0);

@Component({selector:"kit-ring-dial,[kitRingDial]", changeDetection: ChangeDetectionStrategy.OnPush,host:{class:"kit-ring"},
  template:`<svg viewBox="-108 -108 216 216" role="img" [attr.aria-label]="label">
    <circle r="100" class="kit-ring-line"/><circle r="87" class="kit-ring-dash"/>
    <path [attr.d]="fine" class="kit-ring-tick"/><path [attr.d]="major" class="kit-ring-tick" data-major=""/>
    @for (arc of arcs; track $index) {
      <circle r="103.5" pathLength="360" class="kit-ring-arc" [attr.stroke-dasharray]="arc.dash"
        [style.stroke]="arc.color" [style.transform]="arc.rotate"><title>{{arc.label}}</title></circle>
    }
  </svg><div class="kit-ring-center"><ng-content/></div>`})
export class RingDial {
  readonly fine = fine;
  readonly major = major;
  @Input({required:true}) label!: string;
  @Input({required:true}) set shares(shares: readonly Share[]) {
    const total = shares.reduce((sum,item) => sum + Math.max(0,item.value),0);
    let start = -90;
    this.arcs = shares.map(({label,value,color}) => {
      const sweep = total ? Math.max(0,value) / total * 360 : 0, rotate = "rotate(" + start + "deg)";
      start += sweep;
      return { label, color, rotate, dash: Math.max(0, sweep - 2) + " 360" };
    });
  }
  arcs: { label:string; color:string; rotate:string; dash:string }[] = [];
}

export type Bar = {label:string; value:number};
@Component({selector:"kit-bar-chart,[kitBarChart]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-bars",role:"group",tabindex:"0","[attr.aria-label]":"label",
    "(keydown)":"key($event)","(pointerleave)":"at=-1","(blur)":"at=-1"},
  template:`<ul [style.height]="height" [style.--zero]="zero">
    @for (bar of display; track $index) {
      <li (pointerenter)="at=$index" [attr.data-on]="at===$index || null" [attr.aria-label]="bar.label + ': ' + bar.text">
        <i [attr.data-down]="bar.down || null" [attr.data-tone]="signed ? bar.down ? 'down' : 'up' : null" [style.--size]="bar.size"></i>
        <span aria-hidden="true">{{bar.label}}</span>
      </li>
    }
  </ul>
  @if (display[at]; as bar) {
    <div role="status" class="kit-tip" [style.left]="'clamp(3.5rem, ' + (at+.5)/display.length*100 + '%, 100% - 3.5rem)'">
      <strong>{{bar.text}}</strong><span>{{bar.label}}</span>
    </div>
  }`})
export class BarChart {
  @Input({required:true}) label!: string;
  @Input({required:true}) bars: readonly Bar[] = [];
  @Input() format: (value:number) => string = String;
  @Input() height = "12rem";
  @Input({transform:booleanAttribute}) signed = false;
  at = -1;
  display: {label:string; text:string; size:number; down:boolean}[] = [];
  zero = "0%";
  ngOnChanges() {
    let low = 0, high = 0;
    for (const {value} of this.bars) { low = Math.min(low,value); high = Math.max(high,value); }
    const span = high - low || 1;
    this.zero = (-low/span*100) + "%";
    this.display = this.bars.map(({label,value}) => ({label,text:this.format(value),size:Math.abs(value)/span,down:value<0}));
  }
  key(event:KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step || event.defaultPrevented) return;
    event.preventDefault();
    this.at = clamp(this.at < 0 && step < 0 ? this.bars.length - 1 : this.at + step,0,this.bars.length - 1);
  }
}

export type ChartPoint = { time: number; value: number };
/** More points than the line has pixels: of each pixel's points keep the lowest and the highest, so no peak is lost. */
export function thin(rows: readonly ChartPoint[], pixels: number): readonly ChartPoint[] {
  if (rows.length <= pixels * 2) return rows;
  const step = Math.ceil(rows.length / pixels), kept: ChartPoint[] = [rows[0]!];
  for (let from = 1; from < rows.length - 1; from += step) {
    let low = from, high = from;
    for (let i = from; i < Math.min(from + step, rows.length - 1); i++) { if (rows[i]!.value < rows[low]!.value) low = i; if (rows[i]!.value > rows[high]!.value) high = i; }
    kept.push(rows[Math.min(low, high)]!);
    if (low !== high) kept.push(rows[Math.max(low, high)]!);
  }
  kept.push(rows.at(-1)!);
  return kept;
}

function layout(rows: readonly ChartPoint[], width:number, height:number, format:(n:number)=>string, base?:number) {
  if (rows.length<2 || width<40) return;
  let lo=base ?? Infinity, hi=base ?? -Infinity;
  for (const {value} of rows) { if (value<lo) lo=value; if (value>hi) hi=value; }
  const pad=(hi-lo || Math.abs(hi)*.002 || 1)*.1, max=hi+pad;
  const ticks=[hi,(lo+hi)/2,lo].map(n=>({label:format(n),y:12+(max-n)/(hi-lo+2*pad)*(height-36)}));
  const edge=width-Math.min(width*.3,Math.max(...ticks.map(t=>t.label.length))*7+12);
  const from=rows[0]!.time, last=rows.at(-1)!, span=Math.max(1,last.time-from);
  const x=(t:number)=>(t-from)/span*edge, y=(v:number)=>12+(max-v)/(hi-lo+2*pad)*(height-36);
  const stamp=span>2*86_400_000 ? stamps().day : stamps().minute;
  const times=[0,.5,1].map((f,i)=>({x:f*edge,label:stamp.format(from+span*f),anchor:["start","middle","end"][i]}));
  let line="";
  for (const point of thin(rows,edge)) line+=(line ? "L" : "M")+x(point.time).toFixed(1)+" "+y(point.value).toFixed(1);
  return {x,y,edge,ticks,times,line,rows,last,area:line+"L"+x(last.time).toFixed(1)+" "+(height-24)+"L0 "+(height-24)+"Z"};
}

@Component({selector:"kit-line-chart,[kitLineChart]",changeDetection:ChangeDetectionStrategy.OnPush,
  host:{class:"kit-line",role:"img",tabindex:"0","[attr.aria-label]":"label","[attr.data-tone]":"tone","[style.height.px]":"height",
    "(keydown)":"key($event)","(blur)":"select(-1)","(pointerleave)":"select(-1)"},
  template:`@if (view; as v) {
    <svg [attr.width]="width" [attr.height]="height" aria-hidden="true">
      <defs><linearGradient [id]="id" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" class="kit-line-top"/><stop offset="1" class="kit-line-end"/>
      </linearGradient></defs>
      @for (tick of v.ticks; track $index) {
        <line class="kit-line-grid" x1="0" [attr.x2]="v.edge" [attr.y1]="tick.y" [attr.y2]="tick.y"/>
        <text [attr.x]="width" [attr.y]="tick.y+4" text-anchor="end">{{tick.label}}</text>
      }
      @for (time of v.times; track $index) {
        <text [attr.x]="time.x" [attr.y]="height-5" [attr.text-anchor]="time.anchor">{{time.label}}</text>
      }
      <path [attr.d]="v.area" [attr.fill]="'url(#'+id+')'"/>
      @if (base != null) {<line class="kit-line-base" x1="0" [attr.x2]="v.edge" [attr.y1]="v.y(base)" [attr.y2]="v.y(base)"><title>{{baseLabel}}</title></line>}
      <path class="kit-line-path" [attr.d]="v.line"/>
      <circle class="kit-line-last" r="4.5" [attr.cx]="v.x(v.last.time)" [attr.cy]="v.y(v.last.value)"/>
      @if (hit; as h) {
        <line class="kit-line-cross" [attr.x1]="h.x" [attr.x2]="h.x" y1="12" [attr.y2]="height-24"/>
        <circle class="kit-line-last" r="4.5" [attr.cx]="h.x" [attr.cy]="h.y"/>
      }
    </svg>
    @if (hit; as h) {
      <div class="kit-tip" role="status" [style.left.px]="h.left"><strong>{{h.text}}</strong><span>{{h.time}}</span>
        @if (h.delta) {<span>{{h.delta}}</span>}
      </div>
    }
  } @else {<p class="kit-line-empty">{{empty}}</p>}`})
export class LineChart {
  @Input({required:true}) label!: string;
  @Input({required:true}) points: readonly ChartPoint[] = [];
  @Input() format:(value:number)=>string = String;
  @Input() base?: number;
  @Input() baseLabel?: string;
  @Input() compare?: (value:number,base:number)=>string;
  @Input() tone: Tone = "flat";
  @Input() height = 230;
  @Input() empty = "No data yet";
  readonly id = uid();
  private readonly ref = inject(ChangeDetectorRef);
  private readonly host = hostElement();
  private at = -1;
  width = 0;
  view?: ReturnType<typeof layout>;
  hit?: {x:number; y:number; left:number; text:string; time:string; delta?:string};
  constructor() {
    const zone = inject(NgZone), destroy = inject(DestroyRef);
    afterNextRender(() => zone.runOutsideAngular(() => {
      const resize = new ResizeObserver(([entry]) => {
        const width = Math.round(entry!.contentRect.width);
        if (width === this.width) return;
        this.width = width;
        this.ngOnChanges();
        this.ref.markForCheck();
      });
      resize.observe(this.host);
      this.host.addEventListener("pointermove", this.move, {passive:true});
      destroy.onDestroy(() => {
        resize.disconnect();
        this.host.removeEventListener("pointermove", this.move);
      });
    }));
  }
  ngOnChanges() {
    this.view = layout(this.points,this.width,this.height,this.format,this.base);
    this.select(Math.min(this.at,this.points.length-1));
  }
  select(i:number) {
    const v=this.view, p=v?.rows[i];
    this.at=i;
    this.hit = v && p ? {x:v.x(p.time),y:v.y(p.value),left:clamp(v.x(p.time),74,this.width-84),
      text:this.format(p.value),time:stamps().moment.format(p.time),delta:this.base != null ? this.compare?.(p.value,this.base) : undefined} : undefined;
  }
  private readonly move = (event:PointerEvent) => {
    const v=this.view;
    if (!v) return;
    const x=event.clientX-this.host.getBoundingClientRect().left;
    let lo=0, hi=v.rows.length-1;
    while (hi-lo>1) {
      const mid=(lo+hi)>>1;
      if (v.x(v.rows[mid]!.time)<x) lo=mid; else hi=mid;
    }
    const i=x-v.x(v.rows[lo]!.time)<v.x(v.rows[hi]!.time)-x ? lo : hi;
    if (i!==this.at) { this.select(i); this.ref.markForCheck(); }
  };
  key(event:KeyboardEvent) {
    const step=event.key==="ArrowLeft" ? -1 : event.key==="ArrowRight" ? 1 : 0;
    if (!step || event.defaultPrevented) return;
    event.preventDefault();
    this.select(clamp((this.at < 0 ? this.points.length-1 : this.at)+step,0,this.points.length-1));
  }
}
