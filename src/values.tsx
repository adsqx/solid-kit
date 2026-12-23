// Values and states: small, repeated hundreds of times on a page, so each is one element and no more.
import { Show, mergeProps, splitProps } from "solid-js";
import { cls, part, root, slot, styleWith, type Part, type Slot } from "./presentation";
import "./values.css";

/** up / down also show as a sign or a word next to the colour. */
export type Tone = "up" | "down" | "flat";

export function Stat(props: Omit<Part<HTMLDivElement>, "children"> & { label: Slot; value: Slot; unit?: Slot; detail?: Slot; tone?: Tone | undefined; size?: "s" | "m" | "l" | undefined; parts?: { label?: Part<HTMLSpanElement> | undefined; value?: Part<HTMLElement> | undefined; detail?: Part<HTMLElement> | undefined } | undefined }) {
  const [own, rest] = splitProps(props, ["label", "value", "unit", "detail", "tone", "size", "parts"]);
  const attrs = root("kit-stat", rest), label = part("kit-stat-label", own, "label"), value = part("kit-stat-value", own, "value");
  return <div {...attrs} data-size={own.size ?? "m"}>
    <span {...label}>{own.label}</span>
    <strong {...value} data-tone={own.tone}>{own.value}{slot(own, "unit", unit => <small>{unit()}</small>)}</strong>
    {slot(own, "detail", detail => { const attrs = part("kit-stat-detail", own, "detail"); return <small {...attrs}>{detail()}</small>; })}
  </div>;
}

export function Badge(props: Part<HTMLSpanElement> & { tone?: Tone | "accent" | undefined }) {
  const [own, rest] = splitProps(props, ["tone"]), attrs = root("kit-badge", rest);
  return <span {...attrs} data-tone={own.tone ?? "flat"}/>;
}
/** A key on the keyboard. */
export function Kbd(props: Part<HTMLElement>) {
  const [, rest] = splitProps(props, []), attrs = root("kit-kbd", rest);
  return <kbd {...attrs}/>;
}

export function StatusDot(props: Part<HTMLSpanElement> & { status: "online" | "busy" | "offline" }) {
  const [own, rest] = splitProps(props, ["status"]), attrs = root("kit-dot", rest);
  return <span aria-hidden="true" {...attrs} data-status={own.status}/>;
}

/** Dotted strip with a light sweep while `busy`. */
export function DotStrip(props: Omit<Part<HTMLDivElement>, "children"> & { busy?: boolean | undefined }) {
  const [own, rest] = splitProps(props, ["busy"]), attrs = root("kit-dots", rest);
  return <div aria-hidden="true" {...attrs} data-busy={own.busy || undefined}/>;
}

const percent = (value: number) => Math.min(100, Math.max(0, value));
/** LED-style meter: a strip of dots lit up to `value` (0..100). `split` lights the rest in the
 * second colour (buyers / sellers), `at` marks one point on the scale (price in its day range). */
export function DotMeter(props: Omit<Part<HTMLDivElement>, "children"> & { value: number; label: string; split?: boolean | undefined; at?: boolean | undefined }) {
  // Whole percents: a border moving by a fraction of a dot makes the dots blink.
  const [own, rest] = splitProps(props, ["value", "label", "split", "at", "style"]), attrs = root("kit-meter", rest);
  const empty = () => !Number.isFinite(own.value);
  const value = () => empty() ? 50 : Math.round(percent(own.value));
  return <div {...attrs} role="meter" aria-label={own.label} aria-valuemin={0} aria-valuemax={100}
    aria-valuenow={empty() ? undefined : value()} data-empty={empty() || undefined} data-split={own.split || undefined} data-at={own.at || undefined} style={styleWith(own.style, "--at", value() + "%")}/>;
}
/** How far a task is (0..100). Without a value it only says that something runs. */
export function Progress(props: Omit<Part<HTMLDivElement>, "children"> & { value?: number | undefined; label: string }) {
  const [own, rest] = splitProps(props, ["value", "label", "style"]), attrs = root("kit-progress", rest);
  const value = () => own.value === undefined || !Number.isFinite(own.value) ? undefined : percent(own.value);
  return <div {...attrs} role="progressbar" aria-label={own.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value()}
    data-busy={value() === undefined || undefined} style={styleWith(own.style, "--at", String((value() ?? 0) / 100))}/>;
}
/** `label`: said to a reader; without it the spinner is a decoration next to words. */
export function Spinner(props: Omit<Part<HTMLSpanElement>, "children"> & { label?: string | undefined }) {
  const [own, rest] = splitProps(props, ["label"]), attrs = root("kit-spinner", rest);
  return <span {...attrs} role={own.label ? "status" : undefined} aria-label={own.label} aria-hidden={own.label ? undefined : "true"}/>;
}
/** The place of something that is being read. Size it with CSS, or give it a number of text `lines`. */
export function Skeleton(props: Omit<Part<HTMLDivElement>, "children"> & { lines?: number | undefined }) {
  const [own, rest] = splitProps(props, ["lines", "style"]), attrs = root("kit-skeleton", rest);
  return <div aria-hidden="true" {...attrs} data-lines={own.lines} style={own.lines ? styleWith(own.style, "--lines", String(own.lines)) : own.style}/>;
}

export function Empty(props: Omit<Part<HTMLDivElement>, "title"> & { title: Slot; icon?: Slot }) {
  const [own, rest] = splitProps(props, ["title", "icon", "children"]), attrs = root("kit-empty", rest);
  return <div {...attrs}>{own.icon}<strong>{own.title}</strong>{own.children}</div>;
}

/** What just happened or what is wrong. down is announced at once, the rest politely. */
export function Message(props: Part<HTMLParagraphElement> & { tone?: Tone | undefined }) {
  const [own, rest] = splitProps(props, ["tone"]), attrs = root("kit-message", rest);
  return <p role={own.tone === "down" ? "alert" : "status"} {...attrs} data-tone={own.tone ?? "flat"}/>;
}
/** A message with a picture, a title and actions. It is part of the page, so a reader meets it in its place;
 * give it role="alert" when it appears later. */
export function Alert(props: Omit<Part<HTMLDivElement>, "title"> & { title: Slot; tone?: Tone | undefined; icon?: Slot; actions?: Slot }) {
  const [own, rest] = splitProps(props, ["title", "tone", "icon", "actions", "children"]), attrs = root("kit-message kit-alert", rest);
  return <div role="note" {...attrs} data-tone={own.tone ?? "flat"}>
    {slot(own, "icon", icon => <span class="kit-alert-icon" aria-hidden="true">{icon()}</span>)}
    <div><strong>{own.title}</strong>{slot(own, "children", body => <div>{body()}</div>)}</div>{own.actions}
  </div>;
}

/** Dotted bar with a passing light while something is read. */
export function Wait(props: Part<HTMLDivElement> & { label?: string | undefined }) {
  const [own, rest] = splitProps(props, ["label", "children"]);
  const attrs = mergeProps(rest, { get class() { return cls(own.label ? "kit-waiting" : "kit-wait", rest.class); } });
  return <Show when={own.label} fallback={<div aria-hidden="true" {...attrs}/>}>
    <div role="status" {...attrs}><div class="kit-wait" aria-hidden="true"/><span>{own.label}</span></div>
  </Show>;
}
