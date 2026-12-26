// Days as text, "2026-05-04": no time zone can move them, they sort and compare as they are, and a form sends them unchanged.
import { For, Show, createMemo, createSignal, createUniqueId, flag, hydrating, isServer, onMount, splitProps, untrack, watchDom, type JSX } from "#solid";
import { KitButton } from "./button";
import { FormField, fieldProps, type CommonField } from "./field";
import { BackIcon, CalendarIcon, NextIcon } from "./icons";
import { Clear, Must, type ClearProps } from "./native";
import { Popover } from "./popover";
import { cls, give, invoke, root, type Part, type Slot } from "./presentation";
import { localeOf } from "./time";
import "./calendar.css";

export type Day = string;
export type DayRange = { from?: Day | undefined; to?: Day | undefined };
const DAY = 86_400_000, ms = (day: Day) => Date.parse(day + "T00:00:00Z"), iso = (time: number) => new Date(time).toISOString().slice(0, 10);
export const today = (): Day => { const now = new Date(); return iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())); };
const plus = (day: Day, days: number) => iso(ms(day) + days * DAY);
/** The same day of another month, or its last one. */
const plusMonths = (day: Day, months: number) => { const [year, month, date] = day.split("-").map(Number) as [number, number, number]; return iso(Date.UTC(year, month - 1 + months, Math.min(date, new Date(Date.UTC(year, month + months, 0)).getUTCDate()))); };
const format = (lang: string | undefined, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, { ...options, timeZone: "UTC" });
/** The language of a control. The `lang` around it is known once it is in the page. */
function spoken(props: Pick<Common, "locale" | "lang">, node: () => Element) {
  const [near, stand] = createSignal<Element>();
  onMount(() => stand(node()));
  return [createMemo(() => localeOf(props.locale ?? props.lang, near())), near] as const;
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
const names = ["min", "max", "off", "locale", "lang", "weekStart", "jump", "monthLabel", "yearLabel", "backLabel", "nextLabel", "value", "onValueChange", "range"] as const;

export function Calendar(props: CalendarProps) {
  const own = props as CalendarBase & { value: Day | DayRange | undefined; onValueChange: (value: Day | DayRange) => void; range?: boolean | undefined }, attrs = root(own, [...names, "label", "months", "renderDay", "ref", "onKeyDown", "onPointerLeave"], "kit-calendar"), id = createUniqueId();
  const chosen = (): DayRange => own.range ? own.value as DayRange : { from: own.value as Day | undefined, to: own.value as Day | undefined };
  const inside = (day: Day) => (!own.min || day >= own.min) && (!own.max || day <= own.max), free = (day: Day) => inside(day) && !own.off?.(day);
  const clamp = (day: Day) => own.min && day < own.min ? own.min : own.max && day > own.max ? own.max : day;
  const [cursor, setCursor] = createSignal(untrack(() => clamp(chosen().from ?? today()))), [view, setView] = createSignal(untrack(cursor).slice(0, 7)), [over, hover] = createSignal<Day>();
  // A server has its own day and its own language: the days come when the page is alive.
  const fresh = !isServer && !hydrating(), [lang, near] = spoken(own, () => host), here = () => fresh || Boolean(near());
  const now = today(), start = createMemo(() => own.weekStart ?? firstDay(lang()));
  const title = createMemo(() => format(lang(), { month: "long", year: "numeric" })), full = createMemo(() => format(lang(), { dateStyle: "full" }));
  const week = createMemo(() => { if (!here()) return Array.from({ length: 7 }, () => ["\u00a0", ""] as const); const short = format(lang(), { weekday: "short" }), long = format(lang(), { weekday: "long" }); return Array.from({ length: 7 }, (_, index) => { const time = Date.UTC(2024, 0, start() + index); return [short.format(time), long.format(time)] as const; }); });
  let host!: HTMLDivElement;
  const turn = (months: number) => { const next = clamp(plusMonths(view() + "-01", months)); setView(next.slice(0, 7)); setCursor(clamp(plusMonths(cursor(), months))); };
  const walk = (day: Day) => {
    const next = clamp(day), month = next.slice(0, 7);
    setCursor(next);
    if (month < view() || month >= plusMonths(view() + "-01", own.months ?? 1).slice(0, 7)) setView(month);
    queueMicrotask(() => host.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus());
  };
  const pick = (day: Day) => {
    setCursor(day);
    if (!own.range) return (own.onValueChange as OneDay["onValueChange"])(day);
    const { from, to } = chosen();
    (own.onValueChange as ManyDays["onValueChange"])(!from || to ? { from: day } : day < from ? { from: day, to: from } : { from, to: day });
  };
  // A day set from outside, by a field or another calendar, comes into view.
  watchDom(() => chosen().from, day => { if (day && day !== cursor()) { setCursor(clamp(day)); setView(clamp(day).slice(0, 7)); } }, true);
  const key = (event: KeyboardEvent & { currentTarget: HTMLDivElement; target: Element }) => {
    invoke(own.onKeyDown, event);
    const day = (event.target as HTMLElement).dataset["day"];
    if (!day || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const side = getComputedStyle(host).direction === "rtl" ? -1 : 1, column = (new Date(ms(day)).getUTCDay() - start() + 7) % 7;
    const next = { ArrowLeft: () => plus(day, -side), ArrowRight: () => plus(day, side), ArrowUp: () => plus(day, -7), ArrowDown: () => plus(day, 7), Home: () => plus(day, -column), End: () => plus(day, 6 - column),
      PageUp: () => plusMonths(day, event.shiftKey ? -12 : -1), PageDown: () => plusMonths(day, event.shiftKey ? 12 : 1) }[event.key];
    if (next) { event.preventDefault(); walk(next()); }
  };
  /** Ends of what is chosen, or of what would be after the next press. */
  const span = createMemo(() => { const { from, to } = chosen(), end = to ?? (own.range ? over() : undefined); return from && end ? from < end ? [from, end] as const : [end, from] as const : [from, from] as const; });
  const month = (offset: number) => {
    const first = createMemo(() => plusMonths(view() + "-01", offset)), label = `${id}-${offset}`;
    const weeks = createMemo(() => {
      if (!here()) return Array.from({ length: 5 }, () => Array<Day | null>(7).fill(null));
      const day = first(), blank = (new Date(ms(day)).getUTCDay() - start() + 7) % 7, days = Number(plus(plusMonths(day, 1), -1).slice(8)), list: (Day | null)[][] = [];
      for (let at = -blank; at < days; at += 7) list.push(Array.from({ length: 7 }, (_, index) => at + index < 0 || at + index >= days ? null : plus(day, at + index)));
      return list;
    });
    const years = () => { const from = Number((own.min ?? now).slice(0, 4)) - (own.min ? 0 : 100), to = Number((own.max ?? now).slice(0, 4)) + (own.max ? 0 : 10); return Array.from({ length: to - from + 1 }, (_, index) => String(from + index)); };
    // The list goes back to the month that is shown when the chosen one is out of range.
    const jump = (list: HTMLSelectElement, year: string, month: string) => { const next = clamp(`${year}-${month}-01`); setView(next.slice(0, 7)); setCursor(next); list.value = next.split("-")[list.value.length > 2 ? 0 : 1]!; };
    return <div class="kit-month">
      <div class="kit-month-head">
        <Show when={offset === 0} fallback={<span/>}><KitButton look="icon" aria-label={own.backLabel ?? "Previous month"} disabled={Boolean(own.min && view() <= own.min.slice(0, 7))} onClick={() => turn(-1)}><BackIcon/></KitButton></Show>
        <Show when={own.jump && offset === 0 && here()} fallback={<span class="kit-title" id={label} aria-live="polite">{here() ? title().format(ms(first())) : "\u00a0"}</span>}><span class="kit-month-jump" id={label}>
          <select aria-label={own.monthLabel ?? "Month"} onChange={event => jump(event.currentTarget, view().slice(0, 4), event.currentTarget.value)}><For each={Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"))}>{value => <option value={value} selected={value === view().slice(5)}>{format(lang(), { month: "long" }).format(Date.UTC(2024, Number(value) - 1, 1))}</option>}</For></select>
          <select aria-label={own.yearLabel ?? "Year"} onChange={event => jump(event.currentTarget, event.currentTarget.value, view().slice(5))}><For each={years()}>{value => <option value={value} selected={value === view().slice(0, 4)}>{value}</option>}</For></select></span></Show>
        <Show when={offset === (own.months ?? 1) - 1} fallback={<span/>}><KitButton look="icon" aria-label={own.nextLabel ?? "Next month"} disabled={Boolean(own.max && plusMonths(view() + "-01", own.months ?? 1) > own.max)} onClick={() => turn(1)}><NextIcon/></KitButton></Show></div>
      <table role="grid" aria-labelledby={label} aria-multiselectable={flag(own.range || undefined)}><thead><tr><For each={week()}>{([short, long]) => <th scope="col" abbr={long}>{short}</th>}</For></tr></thead>
        <tbody><For each={weeks()}>{days => <tr>{days.map(day => {
          if (!day) return <td/>;
          const number = Number(day.slice(8)), name = own.renderDay && label + "-" + number;
          const edge = () => day === span()[0] || day === span()[1], within = () => Boolean(span()[0] && day >= span()[0]! && day <= span()[1]!);
          return <td role="gridcell" aria-selected={flag(within())} data-within={within() || undefined} data-edge={edge() ? (day === span()[0] ? "from " : "") + (day === span()[1] ? "to" : "") : undefined}>
            <button type="button" class="kit-day" data-day={day} tabindex={day === cursor() ? 0 : -1} disabled={!inside(day)} aria-disabled={flag(!free(day) || undefined)} aria-label={full().format(ms(day))} id={name} aria-labelledby={name && `${name} ${name}-own`} aria-current={day === now ? "date" : undefined} aria-pressed={flag(edge())}
              onClick={() => { if (free(day)) pick(day); }} onPointerOver={() => { if (own.range) hover(day); }}>{name ? <span class="kit-day-own" id={name + "-own"}>{own.renderDay!(day, number) ?? number}</span> : number}</button></td>;
        })}</tr>}</For></tbody></table></div>;
  };
  return <div role="group" aria-label={own.label} {...attrs} ref={element => { host = element; give(own.ref, element); }} onKeyDown={key} onPointerLeave={event => { invoke(own.onPointerLeave, event); hover(undefined); }}><For each={Array.from({ length: own.months ?? 1 }, (_, index) => index)}>{month}</For></div>;
}

/** A field that opens a Calendar under it. With `name` a form sends the day, or a range as `from/to`. Other attributes go to the button. */
export function DatePicker(props: Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonField | keyof Common | "value" | "onClick" | "type" | "children"> & CommonField & Common & ClearProps & (OneDay | ManyDays) & { placeholder?: string | undefined; required?: boolean | undefined; months?: number | undefined; format?: Intl.DateTimeFormatOptions | undefined; label: string }) {
  const [field, calendar, rest] = splitProps(props, fieldProps, [...names, "months"]), attrs = root(rest, ["placeholder", "required", "format", "name", "onClear", "clearLabel", "ref"], "kit-select-button");
  let button!: HTMLButtonElement;
  const [lang] = spoken(calendar, () => button);
  const words = () => {
    const shape = format(lang(), rest.format ?? { dateStyle: "medium" });
    if (!calendar.range) return calendar.value ? shape.format(ms(calendar.value as Day)) : "";
    const { from, to } = calendar.value as DayRange;
    return from ? to ? shape.formatRange(ms(from), ms(to)) : shape.format(ms(from)) + " –" : "";
  };
  const sent = () => calendar.range ? [(calendar.value as DayRange).from, (calendar.value as DayRange).to].filter(Boolean).join("/") : calendar.value as Day ?? "";
  return <FormField {...field} rootClass={cls("kit-date", field.rootClass)}>{state => <>{rest.name && <input type="hidden" name={rest.name} value={sent()} disabled={rest.disabled}/>}<Popover label={props.label} align="start" gap={6} class="kit-date-panel" trigger={open => <button type="button" {...attrs} ref={element => { button = element; give(rest.ref, element); }} aria-required={flag(rest.required)} {...state} {...open}>
      <Show when={words()} fallback={<span class="kit-placeholder">{rest.placeholder ?? "\u00a0"}</span>}><span>{words()}</span></Show><CalendarIcon/></button>}>{close => <Calendar {...calendar as unknown as Omit<CalendarProps & ManyDays, "label">} label={props.label} ref={(host: HTMLElement) => queueMicrotask(() => host.querySelector<HTMLElement>(".kit-day[tabindex='0']")?.focus())} onValueChange={(value: DayRange) => {
      (calendar.onValueChange as (value: DayRange) => void)(value);
      if (!calendar.range || value.to) close();
    }}/>}</Popover>
    <Clear when={Boolean(sent()) && !rest.disabled} onClear={rest.onClear} clearLabel={rest.clearLabel} focus={() => button.focus()}/>
    <Must when={rest.required && !rest.disabled && !sent()} focus={() => button.focus()}/></>}</FormField>;
}
