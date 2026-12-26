/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useId, useLayoutEffect, useMemo, useState, type KeyboardEvent } from "react";
import { KitButton } from "./button";
import { ControlActions, FormField, splitField, type CommonField, type ClearProps } from "./field";
import { BackIcon, CalendarIcon, NextIcon } from "./icons";
import { Popover } from "./popover";
import { cls, part, useElement, type Native, type Part, type Slot } from "./presentation";
import { localeOf } from "../../src/time";
import "../../src/calendar.css";

export type Day = string;
export type DayRange = { from?: Day | undefined; to?: Day | undefined };
const DAY = 86_400_000, ms = (day: Day) => Date.parse(day + "T00:00:00Z"), iso = (time: number) => new Date(time).toISOString().slice(0, 10);
export const today = (): Day => { const now = new Date(); return iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())); };
const plus = (day: Day, days: number) => iso(ms(day) + days * DAY);
/** The same day of another month, or its last one. */
const plusMonths = (day: Day, months: number) => { const [year, month, date] = day.split("-").map(Number) as [number, number, number]; return iso(Date.UTC(year, month - 1 + months, Math.min(date, new Date(Date.UTC(year, month + months, 0)).getUTCDate()))); };
const format = (lang: string | undefined, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, { ...options, timeZone: "UTC" });
/** Where a control stands. The `lang` around it is known once it is in the page. */
function usePlace(node: { current: Element | null }) {
  const [near, stand] = useState<Element | null>(null);
  useLayoutEffect(() => { stand(node.current); }, [node]);
  return near;
}
/** 1 is Monday, 7 is Sunday. */
function firstDay(lang: string | undefined) {
  try { const locale = new Intl.Locale(lang!) as Intl.Locale & { getWeekInfo?: (() => { firstDay: number }) | undefined; weekInfo?: { firstDay: number } | undefined }; return (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1; }
  catch { return 1; }
}

type Common = { min?: Day | undefined; max?: Day | undefined; /** Days that cannot be chosen. */ off?: ((day: Day) => boolean) | undefined;
  /** The language of the names and dates. Without it the nearest `lang` of the page, and then the browser's. */ locale?: string | undefined; /** The older name of `locale`. */ lang?: string | undefined; weekStart?: number | undefined; /** Lists of months and years in the title, for a day far away. */ jump?: boolean | undefined; monthLabel?: string | undefined; yearLabel?: string | undefined; backLabel?: string | undefined; nextLabel?: string | undefined };
type OneDay = { value: Day | undefined; onValueChange: (value: Day) => void; range?: false | undefined };
type ManyDays = { range: true; value: DayRange; onValueChange: (value: DayRange) => void };
type CalendarBase = Omit<Part<HTMLDivElement>, "children"> & Common & { label?: string | undefined; months?: number | undefined; /** Draws a day. A reader hears it after the date; put aria-hidden on what is only for the eyes. */ renderDay?: ((day: Day, number: number) => Slot) | undefined };
export type CalendarProps = CalendarBase & (OneDay | ManyDays);
export function Calendar(props: CalendarProps) {
  const { min, max, off, locale, lang: asked, weekStart, jump, monthLabel, yearLabel, backLabel, nextLabel, value, onValueChange: _change, range, label, months = 1, renderDay, ref, onKeyDown, onPointerLeave, ...rest } = props;
  const [host, connect] = useElement(ref), id = useId();
  const { from, to } = range ? value : { from: value, to: value };
  const clamp = (day: Day) => min && day < min ? min : max && day > max ? max : day;
  const [cursor, setCursor] = useState(() => clamp(from ?? today())), [view, setView] = useState(cursor.slice(0, 7)), [over, hover] = useState<Day>();
  const here = usePlace(host), lang = localeOf(locale ?? asked, here);
  useLayoutEffect(() => {
    const next = clamp(from ?? cursor);
    if (cursor !== next) { setCursor(next); setView(next.slice(0, 7)); }
  }, [from, min, max]);
  const now = today(), end = to ?? (range ? over : undefined) ?? from, [lo, hi] = from && end && from > end ? [end, from] : [from, end];
  const { title, full, week, start, names } = useMemo(() => {
    const start = weekStart ?? firstDay(lang);
    const short = format(lang, { weekday: "short" }), long = format(lang, { weekday: "long" }), month = format(lang, { month: "long" });
    const week = Array.from({ length: 7 }, (_, index) => {
      const t = Date.UTC(2024, 0, start + index);
      return <th key={index} scope="col" abbr={here ? long.format(t) : ""}>{here ? short.format(t) : "\u00a0"}</th>;
    });
    const names = Array.from({ length: 12 }, (_, i) => <option key={i} value={String(i + 1).padStart(2, "0")}>{month.format(Date.UTC(2024, i, 1))}</option>);
    return { start, week, names, title: format(lang, { month: "long", year: "numeric" }), full: format(lang, { dateStyle: "full" }) };
  }, [lang, weekStart, here]);
  const turn = (day: Day) => { const next = clamp(day); setView(next.slice(0, 7)); setCursor(next); };
  function choose(day: Day) {
    setCursor(day);
    if (props.range) props.onValueChange(!from || to ? { from: day } : day < from ? { from: day, to: from } : { from, to: day });
    else props.onValueChange(day);
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    const day = (event.target as HTMLElement).dataset["day"];
    if (!day || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const side = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1, column = (new Date(ms(day)).getUTCDay() - start + 7) % 7;
    const move = { ArrowLeft: () => plus(day, -side), ArrowRight: () => plus(day, side), ArrowUp: () => plus(day, -7), ArrowDown: () => plus(day, 7),
      Home: () => plus(day, -column), End: () => plus(day, 6 - column), PageUp: () => plusMonths(day, event.shiftKey ? -12 : -1), PageDown: () => plusMonths(day, event.shiftKey ? 12 : 1) }[event.key];
    if (!move) return;
    event.preventDefault();
    const next = clamp(move()), month = next.slice(0, 7);
    setCursor(next);
    if (month < view || month >= plusMonths(view + "-01", months).slice(0, 7)) setView(month);
    queueMicrotask(() => host.current?.querySelector<HTMLElement>(".kit-day[tabindex='0']")?.focus());
  }
  const years = () => {
    const first = Number((min ?? now).slice(0, 4)) - (min ? 0 : 100), last = Number((max ?? now).slice(0, 4)) + (max ? 0 : 10);
    return Array.from({ length: last - first + 1 }, (_, i) => <option key={i}>{first + i}</option>);
  };
  function month(offset: number) {
    const first = plusMonths(view + "-01", offset), titleId = id + "-" + offset;
    const blank = (new Date(ms(first)).getUTCDay() - start + 7) % 7, count = Number(plus(plusMonths(first, 1), -1).slice(8));
    return <div key={offset} className="kit-month">
      <div className="kit-month-head">
        {offset === 0 ? <KitButton look="icon" aria-label={backLabel ?? "Previous month"} disabled={!!(min && view <= min.slice(0, 7))}
          onClick={() => turn(plusMonths(first, -1))}><BackIcon/></KitButton> : <span/>}
        {jump && !offset && here ? <span className="kit-month-jump" id={titleId}>
          <select aria-label={monthLabel ?? "Month"} value={view.slice(5)} onChange={event => turn(view.slice(0, 5) + event.currentTarget.value + "-01")}>{names}</select>
          <select aria-label={yearLabel ?? "Year"} value={view.slice(0, 4)} onChange={event => turn(event.currentTarget.value + view.slice(4) + "-01")}>{years()}</select>
        </span> : <span className="kit-title" id={titleId} aria-live="polite">{here ? title.format(ms(first)) : "\u00a0"}</span>}
        {offset === months - 1 ? <KitButton look="icon" aria-label={nextLabel ?? "Next month"} disabled={!!(max && plusMonths(first, 1) > max)}
          onClick={() => turn(plusMonths(view + "-01", 1))}><NextIcon/></KitButton> : <span/>}
      </div>
      <table role="grid" aria-labelledby={titleId} aria-multiselectable={range || undefined}><thead><tr>{week}</tr></thead>
        <tbody>{Array.from({ length: here ? Math.ceil((blank + count) / 7) : 5 }, (_, row) => <tr key={row}>{Array.from({ length: 7 }, (_, col) => {
          const index = row * 7 + col - blank;
          if (!here || index < 0 || index >= count) return <td key={col}/>;
          const day = plus(first, index), within = !!(lo && hi && day >= lo && day <= hi), edge = day === lo || day === hi;
          const outside = day !== clamp(day), inactive = outside || off?.(day), name = renderDay && titleId + "-" + (index + 1);
          return <td key={col} role="gridcell" aria-selected={within} data-within={within || undefined} data-edge={edge ? (day === lo ? "from " : "") + (day === hi ? "to" : "") : undefined}>
            <button type="button" className="kit-day" data-day={day} tabIndex={day === cursor ? 0 : -1} disabled={outside} aria-disabled={inactive || undefined}
              aria-label={full.format(ms(day))} id={name} aria-labelledby={name && `${name} ${name}-own`} aria-current={day === now ? "date" : undefined} aria-pressed={edge}
              onClick={() => { if (!inactive) choose(day); }} onPointerOver={() => { if (range && !to) hover(day); }}>{renderDay ? <span className="kit-day-own" id={name + "-own"}>{renderDay(day, index + 1) ?? index + 1}</span> : index + 1}</button></td>;
        })}</tr>)}</tbody>
      </table>
    </div>;
  }
  return <div role="group" aria-label={label} {...part("kit-calendar", rest)} ref={connect} onKeyDown={key}
    onPointerLeave={event => { onPointerLeave?.(event); hover(undefined); }}>{Array.from({ length: months }, (_, i) => month(i))}</div>;
}

export function DatePicker(props: Omit<Native<"button">, keyof CommonField | keyof Common | "value" | "onClick" | "type" | "children"> & CommonField & Common & ClearProps & (OneDay | ManyDays) & { placeholder?: string | undefined; required?: boolean | undefined; months?: number | undefined; format?: Intl.DateTimeFormatOptions | undefined; label: string }) {
  const [field, { min, max, off, locale, lang: asked, weekStart, jump, monthLabel, yearLabel, backLabel, nextLabel, months, value: _value, range, onValueChange: _change,
    placeholder, required, format: shape, name, onClear, clearLabel, ref, ...rest }] = splitField(props);
  const [button, connect] = useElement(ref), calendar = { min, max, off, locale: locale ?? asked, weekStart, jump, monthLabel, yearLabel, backLabel, nextLabel, months, label: props.label };
  const lang = localeOf(locale ?? asked, usePlace(button));
  const { from, to } = props.range ? props.value : { from: props.value, to: undefined };
  const date = useMemo(() => format(lang, shape ?? { dateStyle: "medium" }), [lang, shape]);
  const words = from ? to ? date.formatRange(ms(from), ms(to)) : date.format(ms(from)) + (range ? " –" : "") : "";
  const sent = [from, to].filter(Boolean).join("/");
  function focusDay(node: HTMLDivElement | null) {
    if (node) queueMicrotask(() => node.querySelector<HTMLElement>(".kit-day[tabindex='0']")?.focus());
  }
  return <FormField {...field} rootClass={cls("kit-date", field.rootClass)}>{state => <>
    {name && <input type="hidden" name={name} value={sent} disabled={rest.disabled}/>}
    <Popover label={props.label} align="start" gap={6} className="kit-date-panel" trigger={open => <button type="button" {...part("kit-select-button", rest)} ref={connect} aria-required={required} {...state} {...open}>
      {words ? <span>{words}</span> : <span className="kit-placeholder">{placeholder ?? "\u00a0"}</span>}<CalendarIcon/></button>}>
      {close => props.range ? <Calendar {...calendar} ref={focusDay} range value={props.value} onValueChange={days => { props.onValueChange(days); if (days.to) close(); }}/> :
        <Calendar {...calendar} ref={focusDay} value={props.value} onValueChange={day => { props.onValueChange(day); close(); }}/>}
    </Popover>
    <ControlActions {...{ onClear, clearLabel, required }} disabled={rest.disabled} filled={!!sent} focus={() => button.current?.focus()}/>
  </>}</FormField>;
}
