import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Directive, ElementRef, EventEmitter, Input, Output, TemplateRef, ViewChild, afterNextRender, booleanAttribute, inject, numberAttribute } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { BackIcon, CalendarIcon, Icon, NextIcon } from "./icons.js";
import { Field } from "./field.js";
import { Popup } from "./popup.js";
import { KitButton } from "./primitives.js";
import { hostElement, rtl, uid, renderNow } from "./shared.js";
import { localeOf } from "../../src/time.js";

export type Day = string;
export type DayRange = { from?: Day | undefined; to?: Day | undefined };
const DAY = 86_400_000, ms = (day: Day) => Date.parse(day + "T00:00:00Z"), iso = (time: number) => new Date(time).toISOString().slice(0, 10);
export const today = (): Day => { const now = new Date(); return iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())); };
const plus = (day: Day, days: number) => iso(ms(day) + days * DAY);
/** The same day of another month, or its last one. */
const plusMonths = (day: Day, months: number) => { const [year, month, date] = day.split("-").map(Number) as [number, number, number]; return iso(Date.UTC(year, month - 1 + months, Math.min(date, new Date(Date.UTC(year, month + months, 0)).getUTCDate()))); };
const format = (lang: string | undefined, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, { ...options, timeZone: "UTC" });
/** 1 is Monday, 7 is Sunday. */
function firstDay(lang: string | undefined) {
  try { const locale = new Intl.Locale(lang!) as Intl.Locale & { getWeekInfo?: (() => { firstDay: number }) | undefined; weekInfo?: { firstDay: number } | undefined }; return (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1; }
  catch { return 1; }
}

@Directive()
abstract class CalendarState {
  @Input() label="Calendar";
  /** The language of the names and dates. Without it the nearest `lang` of the page, and then the browser's. */
  @Input() locale?:string;
  /** The older name of `locale`. */
  @Input() lang?:string;
  protected readonly host=hostElement();
  /** The `lang` around it is known only once it is in the page, and then it may be another one. */
  protected language?:string;
  constructor() {
    const changes=inject(ChangeDetectorRef);
    afterNextRender(()=>{ const was=this.language; if (localeOf(this.locale ?? this.lang,this.host)!==was) { this.ngOnChanges(); changes.markForCheck(); } });
  }
  abstract ngOnChanges():void;
  protected read() { return this.language=localeOf(this.locale ?? this.lang,this.host.isConnected ? this.host : null); }
  @Input() weekStart?:number;
  @Input() min?:Day;
  @Input() max?:Day;
  @Input() off?:(day:Day)=>boolean;
  @Input() value?:Day;
  @Input() range?:DayRange;
  @Input() backLabel="Previous month";
  @Input() nextLabel="Next month";
  /** How many months stand side by side. */
  @Input({transform:numberAttribute}) months=1;
  /** Lists of months and years in the title, for a day far away. */
  @Input({transform:booleanAttribute}) jump=false;
  @Input() monthLabel="Month";
  @Input() yearLabel="Year";
  @Output() readonly valueChange=new EventEmitter<Day>();
  @Output() readonly rangeChange=new EventEmitter<DayRange>();
  readonly id=uid();
}

interface Cell {day:Day; number:number; disabled:boolean; blocked:boolean; label:string}
@Component({selector:"kit-calendar",changeDetection:ChangeDetectionStrategy.OnPush,imports:[KitButton,Icon,NgTemplateOutlet],
  host:{class:"kit-calendar",role:"group","[attr.aria-label]":"label","(keydown)":"key($event)","(pointerleave)":"span()"},
  template:`@for (month of shown; track $index; let first=$first, last=$last, i=$index) {<div class="kit-month">
    <div class="kit-month-head">
      @if (first) {<button kitButton look="icon" [attr.aria-label]="backLabel" [disabled]="!back" (click)="move(-1)"><svg [kitIcon]="backGlyph"/></button>} @else {<span></span>}
      @if (jump && first) {<span class="kit-month-jump" [id]="id+'-'+i">
        <select #monthList [attr.aria-label]="monthLabel" (change)="leap(monthList, month.first.slice(0,4), monthList.value)">@for (m of monthNames; track m.value) {<option [value]="m.value" [selected]="m.value===month.first.slice(5,7)">{{m.name}}</option>}</select>
        <select #yearList [attr.aria-label]="yearLabel" (change)="leap(yearList, yearList.value, month.first.slice(5,7))">@for (y of years; track y) {<option [value]="y" [selected]="y===month.first.slice(0,4)">{{y}}</option>}</select></span>}
      @else {<span class="kit-title" [id]="id+'-'+i" aria-live="polite">{{month.title}}</span>}
      @if (last) {<button kitButton look="icon" [attr.aria-label]="nextLabel" [disabled]="!next" (click)="move(1)"><svg [kitIcon]="nextGlyph"/></button>} @else {<span></span>}
    </div>
    <table role="grid" [attr.aria-labelledby]="id+'-'+i" [attr.aria-multiselectable]="range ? true : null">
      <thead><tr>@for (w of week; track $index) {<th scope="col" [abbr]="w.long">{{w.short}}</th>}</tr></thead>
      <tbody>@for (row of month.rows; track $index) {<tr>
        @for (c of row; track $index) {
          @if (c) {
            <td role="gridcell" [attr.data-within]="within(c.day) || null" [attr.aria-selected]="within(c.day)" [attr.data-edge]="edge(c.day)">
              <button type="button" class="kit-day" [attr.data-day]="c.day" [tabIndex]="cursor===c.day ? 0 : -1"
                [disabled]="c.disabled" [attr.aria-disabled]="c.blocked || null" [attr.aria-label]="c.label" [attr.id]="dayTemplate ? id+c.day : null" [attr.aria-labelledby]="dayTemplate ? id+c.day+' '+id+c.day+'-own' : null"
                [attr.aria-pressed]="!!edge(c.day)" [attr.aria-current]="c.day===now ? 'date' : null"
                (click)="!c.blocked && choose(c.day)" (pointerover)="range && span(c.day)">@if (dayTemplate) {<span class="kit-day-own" [id]="id+c.day+'-own'"><ng-container *ngTemplateOutlet="dayTemplate; context: {$implicit: c.day, number: c.number}"/></span>} @else {{{c.number}}}</button>
            </td>
          } @else {<td></td>}
        }
      </tr>}</tbody>
    </table>
  </div>}`})
export class Calendar extends CalendarState {
  private readonly fresh=renderNow();
  /** Draws what is in a day instead of its number: `<ng-template let-day let-number="number">`. A reader hears it after the
   *  date; put aria-hidden on what is only for the eyes, such as the number. */
  @Input() dayTemplate?:TemplateRef<{$implicit:Day;number:number}>;
  readonly backGlyph=BackIcon;
  readonly nextGlyph=NextIcon;
  readonly now=today();
  shown:{first:Day;title:string;rows:(Cell|null)[][]}[]=[];
  week:{short:string;long:string}[]=[];
  monthNames:{value:string;name:string}[]=[];
  years:string[]=[];
  /** The first month on screen, as year-month. */
  private view="";
  cursor=this.now;
  private first=1;
  private from?:Day;
  private to?:Day;
  back=true;
  next=true;
  ngOnChanges() {
    this.cursor=this.clamp(this.range?.from ?? this.value ?? this.cursor);
    const lang=this.read();
    this.first=this.weekStart ?? firstDay(lang);
    const short=format(lang,{weekday:"short"}),long=format(lang,{weekday:"long"});
    this.week=Array.from({length:7},(_,i)=>{
      const date=Date.UTC(2024,0,this.first+i);
      return {short:short.format(date),long:long.format(date)};
    });
    const month=format(lang,{month:"long"});
    this.monthNames=Array.from({length:12},(_,i)=>({value:String(i+1).padStart(2,"0"),name:month.format(Date.UTC(2024,i,1))}));
    const from=Number((this.min ?? this.now).slice(0,4))-(this.min ? 0 : 100), to=Number((this.max ?? this.now).slice(0,4))+(this.max ? 0 : 10);
    this.years=Array.from({length:to-from+1},(_,i)=>String(from+i));
    this.span();
    this.follow();
    this.render();
  }
  ngOnInit() { if (!this.shown.length) this.ngOnChanges(); }
  /** Brings the month of the day with the focus on screen. */
  private follow() {
    const month=this.cursor.slice(0,7);
    if (this.view && month>=this.view && month<plusMonths(this.view+"-01",this.months).slice(0,7)) return false;
    this.view=month;
    return true;
  }
  private clamp(day:Day) { return this.min && day<this.min ? this.min : this.max && day>this.max ? this.max : day; }
  private column(day:Day) { return (new Date(ms(day)).getUTCDay()-this.first+7)%7; }
  private render() {
    const start=this.view+"-01", title=format(this.language,{month:"long",year:"numeric"}), full=format(this.language,{dateStyle:"full"});
    this.back=!this.min || start>this.min;
    this.next=!this.max || plusMonths(start,this.months)<=this.max;
    this.shown=Array.from({length:this.months},(_,offset)=>{
      const first=plusMonths(start,offset), days=(ms(plusMonths(first,1))-ms(first))/DAY, rows:(Cell|null)[][]=[];
      for (let from=-this.column(first);from<days;from+=7) {
        rows.push(Array.from({length:7},(_,i)=>{
          if (from+i<0 || from+i>=days) return null;
          const day=plus(first,from+i),disabled=this.clamp(day)!==day;
          return {day,number:from+i+1,disabled,blocked:disabled || !!this.off?.(day),label:full.format(ms(day))};
        }));
      }
      return {first,title:title.format(ms(first)),rows};
    });
  }
  span(over?:Day) {
    const start=this.range?.from ?? this.value, end=this.range?.to ?? over ?? start;
    this.from=start && end && end<start ? end : start;
    this.to=start && end && end<start ? start : end;
  }
  edge(day:Day) { return day===this.from ? day===this.to ? "from to" : "from" : day===this.to ? "to" : null; }
  within(day:Day) { return !!(this.from && this.to && day>=this.from && day<=this.to); }
  choose(day:Day) {
    this.fresh();
    this.cursor=day;
    if (!this.range) { this.valueChange.emit(day); return; }
    const {from,to}=this.range;
    this.rangeChange.emit(!from || to ? {from:day} : day<from ? {from:day,to:from} : {from,to:day});
  }
  move(months:number) {
    this.view=this.clamp(plusMonths(this.view+"-01",months)).slice(0,7);
    this.cursor=this.clamp(plusMonths(this.cursor,months));
    this.render();
  }
  leap(list:HTMLSelectElement,year:string,month:string) {
    this.cursor=this.clamp(`${year}-${month}-01`);
    this.view=this.cursor.slice(0,7);
    this.render();
    // A month out of range falls back to the nearest one, and the list shows it.
    list.value=this.view.split("-")[list.value.length>2 ? 0 : 1]!;
  }
  key(event:KeyboardEvent) {
    const day=(event.target as HTMLElement).dataset["day"];
    if (!day || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const dir=rtl(this.host) ? -1 : 1, col=this.column(day);
    const delta={ArrowLeft:-dir,ArrowRight:dir,ArrowUp:-7,ArrowDown:7,Home:-col,End:6-col}[event.key];
    const page=event.key==="PageUp" ? -1 : event.key==="PageDown" ? 1 : 0;
    if (delta===undefined && !page) return;
    event.preventDefault();
    this.fresh();
    this.cursor=this.clamp(page ? plusMonths(day,page*(event.shiftKey ? 12 : 1)) : plus(day,delta!));
    if (this.follow()) this.render();
    // At once: the next key has to come to the day this one went to.
    this.fresh();
    this.host.querySelector<HTMLElement>(".kit-day[tabindex='0']")?.focus();
  }
}
@Component({selector:"kit-date-picker",changeDetection:ChangeDetectionStrategy.OnPush,imports:[Field,Calendar,Popup,Icon],
  template:`<kit-field class="kit-date" [label]="label" [controlId]="id" [hint]="hint" [error]="error">
    <button #button type="button" class="kit-select-button" [id]="id" [disabled]="disabled" aria-haspopup="dialog"
      [attr.aria-expanded]="shown" [attr.aria-required]="required || null" [attr.aria-invalid]="error ? true : null" [attr.popovertarget]="id+'-panel'">
      <span [class.kit-placeholder]="!words">{{words || placeholder}}</span><svg [kitIcon]="calendarGlyph"/>
    </button>
    @if (required && !disabled && !sent) {<input class="kit-must" required aria-hidden="true" tabindex="-1" (invalid)="button.focus()">}
    @if (clear.observed && sent && !disabled) {<button type="button" class="kit-button kit-field-clear" data-look="icon" [attr.aria-label]="clearLabel" (click)="clear.emit(); button.focus()">×</button>}
    @if (name) {<input type="hidden" [name]="name" [value]="sent" [disabled]="disabled">}
  </kit-field>
  <div #panel [id]="id+'-panel'" [kitPopup]="button" class="kit-date-panel kit-popover-panel kit-card" data-tone="raised"
    role="dialog" [attr.aria-label]="label" (visibleChange)="sync($event)">
    @if (shown) {<kit-calendar [label]="label" [locale]="locale ?? lang" [value]="value" [range]="range" [weekStart]="weekStart" [min]="min" [months]="months" [jump]="jump" [monthLabel]="monthLabel" [yearLabel]="yearLabel"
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
  @Input({transform:booleanAttribute}) required=false;
  /** How the chosen day is written. */
  @Input() format?:Intl.DateTimeFormatOptions;
  @Input() clearLabel="Clear";
  /** Listen to get a button that empties the field. */
  @Output() readonly clear=new EventEmitter<void>();
  @ViewChild("panel") private panel!:ElementRef<HTMLElement>;
  @ViewChild("button") private buttonRef!:ElementRef<HTMLButtonElement>;
  get button() { return this.buttonRef.nativeElement; }
  words="";
  sent="";
  shown=false;
  ngOnChanges() {
    const dates=this.range ? [this.range.from,this.range.to] : [this.value], fmt=format(this.read(),this.format ?? {dateStyle:"medium"});
    const [from,to]=dates;
    this.words=!this.range ? from ? fmt.format(ms(from)) : "" : from ? to ? fmt.formatRange(ms(from),ms(to)) : fmt.format(ms(from))+" –" : "";
    this.sent=dates.filter(Boolean).join("/");
  }
  sync(open:boolean) {
    this.shown=open;
    if (open) requestAnimationFrame(()=>this.panel.nativeElement.querySelector<HTMLElement>(".kit-day[tabindex='0']")?.focus());
  }
  close() { this.panel.nativeElement.hidePopover(); this.button.focus(); }
}
