// Values and states: small, repeated hundreds of times on a page, so each is one element and no more.
import { Show, mergeProps, splitProps } from "solid-js";
import { cls, dress, root, slot, styleWith, type Part, type Slot } from "./presentation";
import "./values.css";

/** up / down also show as a sign or a word next to the colour. */
export type Tone = "up" | "down" | "flat";

export function Stat(props: Omit<Part<HTMLDivElement>, "children"> & { label: Slot; value: Slot; unit?: Slot; detail?: Slot; tone?: Tone | undefined; size?: "s" | "m" | "l" | undefined; parts?: { label?: Part<HTMLSpanElement> | undefined; value?: Part<HTMLElement> | undefined; detail?: Part<HTMLElement> | undefined } | undefined }) {
  const attrs = root(props, ["label", "value", "unit", "detail", "tone", "size", "parts"], "kit-stat", { get "data-size"() { return props.size ?? "m"; } });
  return <div {...attrs}>
    {/*@once*/ dress(<span class="kit-stat-label">{props.label}</span>, props, "label")}
    {/*@once*/ dress(<strong class="kit-stat-value" data-tone={props.tone}>{props.value}{/*@once*/ slot(props, "unit", unit => <small>{unit()}</small>)}</strong>, props, "value")}
    {/*@once*/ slot(props, "detail", detail => dress(<small class="kit-stat-detail">{detail()}</small>, props, "detail"))}
  </div>;
}

export function Badge(props: Part<HTMLSpanElement> & { tone?: Tone | "accent" | undefined }) {
  const attrs = root(props, ["tone"], "kit-badge", { get "data-tone"() { return props.tone ?? "flat"; } });
  return <span {...attrs}/>;
}
/** A key on the keyboard. */
export function Kbd(props: Part<HTMLElement>) {
  const attrs = root(props, [], "kit-kbd");
  return <kbd {...attrs}/>;
}

export function StatusDot(props: Part<HTMLSpanElement> & { status: "online" | "busy" | "offline" }) {
  const attrs = root(props, ["status"], "kit-dot", { get "aria-hidden"() { return props["aria-hidden"] ?? "true"; }, get "data-status"() { return props.status; } });
  return <span {...attrs}/>;
}

/** Dotted strip with a light sweep while `busy`. */
export function DotStrip(props: Omit<Part<HTMLDivElement>, "children"> & { busy?: boolean | undefined }) {
  const attrs = root(props, ["busy"], "kit-dots", { get "aria-hidden"() { return props["aria-hidden"] ?? "true"; }, get "data-busy"() { return props.busy || undefined; } });
  return <div {...attrs}/>;
}

const percent = (value: number) => Math.min(100, Math.max(0, value));
/** LED-style meter: a strip of dots lit up to `value` (0..100). `split` lights the rest in the
 * second colour (buyers / sellers), `at` marks one point on the scale (price in its day range). */
export function DotMeter(props: Omit<Part<HTMLDivElement>, "children"> & { value: number; label: string; split?: boolean | undefined; at?: boolean | undefined }) {
  // Whole percents: a border moving by a fraction of a dot makes the dots blink.
  const empty = () => !Number.isFinite(props.value);
  const value = () => empty() ? 50 : Math.round(percent(props.value));
  const attrs = root(props, ["value", "label", "split", "at", "style"], "kit-meter", {
    role: "meter", get "aria-label"() { return props.label; }, "aria-valuemin": 0, "aria-valuemax": 100, get "aria-valuenow"() { return empty() ? undefined : value(); },
    get "data-empty"() { return empty() || undefined; }, get "data-split"() { return props.split || undefined; }, get "data-at"() { return props.at || undefined; }, get style() { return styleWith(props.style, "--at", value() + "%"); },
  });
  return <div {...attrs}/>;
}
/** How far a task is (0..100). Without a value it only says that something runs. */
export function Progress(props: Omit<Part<HTMLDivElement>, "children"> & { value?: number | undefined; label: string }) {
  const value = () => props.value === undefined || !Number.isFinite(props.value) ? undefined : percent(props.value);
  const attrs = root(props, ["value", "label", "style"], "kit-progress", {
    role: "progressbar", get "aria-label"() { return props.label; }, "aria-valuemin": 0, "aria-valuemax": 100, get "aria-valuenow"() { return value(); },
    get "data-busy"() { return value() === undefined || undefined; }, get style() { return styleWith(props.style, "--at", String((value() ?? 0) / 100)); },
  });
  return <div {...attrs}/>;
}
/** `label`: said to a reader; without it the spinner is a decoration next to words. */
export function Spinner(props: Omit<Part<HTMLSpanElement>, "children"> & { label?: string | undefined }) {
  const attrs = root(props, ["label"], "kit-spinner", { get role() { return props.label ? "status" : undefined; }, get "aria-label"() { return props.label; }, get "aria-hidden"() { return props.label ? undefined : "true"; } });
  return <span {...attrs}/>;
}
/** The place of something that is being read. Size it with CSS, or give it a number of text `lines`. */
export function Skeleton(props: Omit<Part<HTMLDivElement>, "children"> & { lines?: number | undefined }) {
  const attrs = root(props, ["lines", "style"], "kit-skeleton", {
    get "aria-hidden"() { return props["aria-hidden"] ?? "true"; }, get "data-lines"() { return props.lines; }, get style() { return props.lines ? styleWith(props.style, "--lines", String(props.lines)) : props.style; },
  });
  return <div {...attrs}/>;
}

export function Empty(props: Omit<Part<HTMLDivElement>, "title"> & { title: Slot; icon?: Slot }) {
  const attrs = root(props, ["title", "icon", "children"], "kit-empty");
  return <div {...attrs}>{props.icon}<strong>{props.title}</strong>{props.children}</div>;
}

/** What just happened or what is wrong. down is announced at once, the rest politely. */
export function Message(props: Part<HTMLParagraphElement> & { tone?: Tone | undefined }) {
  const attrs = root(props, ["tone"], "kit-message");
  return <p role={props.tone === "down" ? "alert" : "status"} {...attrs} data-tone={props.tone ?? "flat"}/>;
}
/** A message with a picture, a title and actions. It is part of the page, so a reader meets it in its place;
 * give it role="alert" when it appears later. */
export function Alert(props: Omit<Part<HTMLDivElement>, "title"> & { title: Slot; tone?: Tone | undefined; icon?: Slot; actions?: Slot }) {
  const attrs = root(props, ["title", "tone", "icon", "actions", "children"], "kit-message kit-alert");
  return <div role="note" {...attrs} data-tone={props.tone ?? "flat"}>
    {slot(props, "icon", icon => <span class="kit-alert-icon" aria-hidden="true">{icon()}</span>)}
    <div><strong>{props.title}</strong>{slot(props, "children", body => <div>{body()}</div>)}</div>{props.actions}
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
