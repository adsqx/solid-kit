import { ChangeDetectionStrategy, Component, Directive, ElementRef, EventEmitter, Input, Output, ViewChild, booleanAttribute } from "@angular/core";
import { BackIcon, CalendarIcon, Icon, NextIcon } from "./icons.js";
import { Field } from "./forms.js";
import { Popup } from "./overlays.js";
import { KitButton } from "./primitives.js";
import { hostElement, rtl, uid } from "./shared.js";

export type Day = string;
export type DayRange = { from?: Day | undefined; to?: Day | undefined };
const DAY = 86_400_000, ms = (day: Day) => Date.parse(day + "T00:00:00Z"), iso = (time: number) => new Date(time).toISOString().slice(0, 10);
export const today = (): Day => { const now = new Date(); return iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())); };
const plus = (day: Day, days: number) => iso(ms(day) + days * DAY);
/** The same day of another month, or its last one. */
const plusMonths = (day: Day, months: number) => { const [year, month, date] = day.split("-").map(Number) as [number, number, number]; return iso(Date.UTC(year, month - 1 + months, Math.min(date, new Date(Date.UTC(year, month + months, 0)).getUTCDate()))); };
const pageLang = () => typeof document === "undefined" ? "" : document.documentElement.lang;
const format = (lang: string | undefined, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang || pageLang() || undefined, { ...options, timeZone: "UTC" });
/** 1 is Monday, 7 is Sunday. */
function firstDay(lang: string | undefined) {
  try { const locale = new Intl.Locale(lang || pageLang() || "en-GB") as Intl.Locale & { getWeekInfo?: (() => { firstDay: number }) | undefined; weekInfo?: { firstDay: number } | undefined }; return (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1; }
  catch { return 1; }
}

@Directive()
abstract class CalendarState {
  @Input() label="Calendar";
  @Input() lang?:string;
  @Input() weekStart?:number;
  @Input() min?:Day;
  @Input() max?:Day;
  @Input() off?:(day:Day)=>boolean;
  @Input() value?:Day;
  @Input() range?:DayRange;
  @Input() backLabel="Previous month";
  @Input() nextLabel="Next month";
  @Output() readonly valueChange=new EventEmitter<Day>();
  @Output() readonly rangeChange=new EventEmitter<DayRange>();
  readonly id=uid();
}

interface Cell {day:Day; number:number; disabled:boolean; blocked:boolean; label:string}
@Component({selector:"kit-calendar",changeDetection:ChangeDetectionStrategy.OnPush,imports:[KitButton,Icon],
  host:{class:"kit-calendar",role:"group","[attr.aria-label]":"label","(keydown)":"key($event)","(pointerleave)":"span()"},
  template:`<div class="kit-month">
    <div class="kit-month-head">
      <button kitButton look="icon" [attr.aria-label]="backLabel" [disabled]="!back" (click)="move(-1)"><svg [kitIcon]="backGlyph"/></button>
      <span class="kit-title" [id]="id" aria-live="polite">{{title}}</span>
      <button kitButton look="icon" [attr.aria-label]="nextLabel" [disabled]="!next" (click)="move(1)"><svg [kitIcon]="nextGlyph"/></button>
    </div>
    <table role="grid" [attr.aria-labelledby]="id" [attr.aria-multiselectable]="range ? true : null">
      <thead><tr>@for (w of week; track $index) {<th scope="col" [abbr]="w.long">{{w.short}}</th>}</tr></thead>
      <tbody>@for (row of rows; track $index) {<tr>
        @for (c of row; track $index) {
          @if (c) {
            <td role="gridcell" [attr.data-within]="within(c.day) || null" [attr.aria-selected]="within(c.day)" [attr.data-edge]="edge(c.day)">
              <button type="button" class="kit-day" [attr.data-day]="c.day" [tabIndex]="cursor===c.day ? 0 : -1"
                [disabled]="c.disabled" [attr.aria-disabled]="c.blocked || null" [attr.aria-label]="c.label"
                [attr.aria-pressed]="!!edge(c.day)" [attr.aria-current]="c.day===now ? 'date' : null"
                (click)="!c.blocked && choose(c.day)" (pointerover)="range && span(c.day)">{{c.number}}</button>
            </td>
          } @else {<td></td>}
        }
      </tr>}</tbody>
    </table>
  </div>`})
export class Calendar extends CalendarState {
  readonly backGlyph=BackIcon;
  readonly nextGlyph=NextIcon;
  private readonly host=hostElement();
  readonly now=today();
  rows:(Cell|null)[][]=[];
  week:{short:string;long:string}[]=[];
  title="";
  cursor=this.now;
  private first=1;
  private from?:Day;
  private to?:Day;
  back=true;
  next=true;
  ngOnChanges() {
    this.cursor=this.clamp(this.range?.from ?? this.value ?? this.cursor);
    this.first=this.weekStart ?? firstDay(this.lang);
    const short=format(this.lang,{weekday:"short"}),long=format(this.lang,{weekday:"long"});
    this.week=Array.from({length:7},(_,i)=>{
      const date=Date.UTC(2024,0,this.first+i);
      return {short:short.format(date),long:long.format(date)};
    });
    this.span();
    this.render();
  }
  ngOnInit() { if (!this.rows.length) this.ngOnChanges(); }
  private clamp(day:Day) { return this.min && day<this.min ? this.min : this.max && day>this.max ? this.max : day; }
  private column(day:Day) { return (new Date(ms(day)).getUTCDay()-this.first+7)%7; }
  private render() {
    const first=this.cursor.slice(0,7)+"-01", next=plusMonths(first,1), full=format(this.lang,{dateStyle:"full"});
    this.back=!this.min || first>this.min;
    this.next=!this.max || next<=this.max;
    this.title=format(this.lang,{month:"long",year:"numeric"}).format(ms(first));
    const days=(ms(next)-ms(first))/DAY;
    this.rows=[];
    for (let from=-this.column(first);from<days;from+=7) {
      this.rows.push(Array.from({length:7},(_,i)=>{
        if (from+i<0 || from+i>=days) return null;
        const day=plus(first,from+i),disabled=this.clamp(day)!==day;
        return {day,number:from+i+1,disabled,blocked:disabled || !!this.off?.(day),label:full.format(ms(day))};
      }));
    }
  }
  span(over?:Day) {
    const start=this.range?.from ?? this.value, end=this.range?.to ?? over ?? start;
    this.from=start && end && end<start ? end : start;
    this.to=start && end && end<start ? start : end;
  }
  edge(day:Day) { return day===this.from ? day===this.to ? "from to" : "from" : day===this.to ? "to" : null; }
  within(day:Day) { return !!(this.from && this.to && day>=this.from && day<=this.to); }
  choose(day:Day) {
    this.cursor=day;
    if (!this.range) { this.valueChange.emit(day); return; }
    const {from,to}=this.range;
    this.rangeChange.emit(!from || to ? {from:day} : day<from ? {from:day,to:from} : {from,to:day});
  }
  move(months:number) { this.cursor=this.clamp(plusMonths(this.cursor,months)); this.render(); }
  key(event:KeyboardEvent) {
    const day=(event.target as HTMLElement).dataset["day"];
    if (!day || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const dir=rtl(this.host) ? -1 : 1, col=this.column(day);
    const delta={ArrowLeft:-dir,ArrowRight:dir,ArrowUp:-7,ArrowDown:7,Home:-col,End:6-col}[event.key];
    const page=event.key==="PageUp" ? -1 : event.key==="PageDown" ? 1 : 0;
    if (delta===undefined && !page) return;
    event.preventDefault();
    this.cursor=this.clamp(page ? plusMonths(day,page*(event.shiftKey ? 12 : 1)) : plus(day,delta!));
    if (this.cursor.slice(0,7)!==day.slice(0,7)) this.render();
    requestAnimationFrame(()=>this.host.querySelector<HTMLElement>(".kit-day[tabindex='0']")?.focus());
  }
}
@Component({selector:"kit-date-picker",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Field,Calendar,Popup,Icon],
  template:`<kit-field class="kit-date" [label]="label" [controlId]="id" [hint]="hint" [error]="error">
    <button #button type="button" class="kit-select-button" [id]="id" [disabled]="disabled" aria-haspopup="dialog"
      [attr.aria-expanded]="shown" [attr.aria-invalid]="error ? true : null" [attr.popovertarget]="id+'-panel'">
      <span [class.kit-placeholder]="!words">{{words || placeholder}}</span><svg [kitIcon]="calendarGlyph"/>
    </button>
    @if (name) {<input type="hidden" [name]="name" [value]="sent" [disabled]="disabled">}
  </kit-field>
  <div #panel [id]="id+'-panel'" [kitPopup]="button" class="kit-date-panel kit-popover-panel kit-card" data-tone="raised"
    role="dialog" [attr.aria-label]="label" (visibleChange)="sync($event)">
    @if (shown) {<kit-calendar [label]="label" [lang]="lang" [value]="value" [range]="range" [weekStart]="weekStart" [min]="min"
      [max]="max" [off]="off" [nextLabel]="nextLabel" [backLabel]="backLabel" (valueChange)="valueChange.emit($event); close()"
      (rangeChange)="rangeChange.emit($event); $event.to && close()"/>}
  </div>`})
export class DatePicker extends CalendarState {
  readonly calendarGlyph=CalendarIcon;
  @Input() name?:string;
  @Input() placeholder="";
  @Input() error?:string;
  @Input() hint?:string;
  @Input({transform:booleanAttribute}) disabled=false;
  @ViewChild("panel") private panel!:ElementRef<HTMLElement>;
  @ViewChild("button") private button!:ElementRef<HTMLButtonElement>;
  words="";
  sent="";
  shown=false;
  ngOnChanges() {
    const dates=this.range ? [this.range.from,this.range.to] : [this.value], fmt=format(this.lang,{dateStyle:"medium"});
    this.words=dates.filter(Boolean).map(day=>fmt.format(ms(day!))).join(" – ");
    this.sent=dates.filter(Boolean).join("/");
  }
  sync(open:boolean) {
    this.shown=open;
    if (open) requestAnimationFrame(()=>this.panel.nativeElement.querySelector<HTMLElement>(".kit-day[tabindex='0']")?.focus());
  }
  close() { this.panel.nativeElement.hidePopover(); this.button.nativeElement.focus(); }
}
