/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { cls, css, has, part, type Part, type Slot } from "./presentation";
import "../../src/values.css";

export { Badge } from "./badge";
export { Empty, Wait } from "./wait";
export type Tone = "up" | "down" | "flat";
type Box = Part<HTMLDivElement>;
type Plain = Omit<Box, "children">;

export function Stat({ label, value, unit, detail, tone, size = "m", className, parts, ...rest }: Plain & {
  label: Slot; value: Slot; unit?: Slot; detail?: Slot; tone?: Tone | undefined; size?: "s" | "m" | "l" | undefined;
  parts?: { label?: Part<HTMLSpanElement> | undefined; value?: Part<HTMLElement> | undefined; detail?: Part<HTMLElement> | undefined } | undefined;
}) {
  return <div {...rest} className={cls("kit-stat", className)} data-size={size}>
    <span {...part("kit-stat-label", parts?.label)}>{label}</span>
    <strong {...part("kit-stat-value", parts?.value)} data-tone={tone}>{value}{has(unit) && <small>{unit}</small>}</strong>
    {has(detail) && <small {...part("kit-stat-detail", parts?.detail)}>{detail}</small>}
  </div>;
}
export function Kbd(props: Part<HTMLElement>) { return <kbd {...part("kit-kbd", props)}/>; }
export function StatusDot({ status, ...rest }: Part<HTMLSpanElement> & { status: "online" | "busy" | "offline" }) {
  return <span aria-hidden="true" {...part("kit-dot", rest)} data-status={status}/>;
}
export function DotStrip({ busy, ...rest }: Plain & { busy?: boolean | undefined }) {
  return <div aria-hidden="true" {...part("kit-dots", rest)} data-busy={busy || undefined}/>;
}
const percent = (value: number) => Math.min(100, Math.max(0, value));
export function DotMeter({ value, label, split, at, style, ...rest }: Plain & { value: number; label: string; split?: boolean | undefined; at?: boolean | undefined }) {
  const level = Number.isFinite(value) ? Math.round(percent(value)) : undefined;
  return <div {...part("kit-meter", rest)} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}
    data-empty={level === undefined || undefined} data-split={split || undefined} data-at={at || undefined} style={css(style, { "--at": (level ?? 50) + "%" })}/>;
}
export function Progress({ value, label, style, ...rest }: Plain & { value?: number | undefined; label: string }) {
  const level = value !== undefined && Number.isFinite(value) ? percent(value) : undefined;
  return <div {...part("kit-progress", rest)} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}
    data-busy={level === undefined || undefined} style={css(style, { "--at": (level ?? 0) / 100 })}/>;
}
export function Spinner({ "aria-label": said, label = said, ...rest }: Omit<Part<HTMLSpanElement>, "children"> & { label?: string | undefined }) {
  return <span {...part("kit-spinner", rest)} role={label ? "status" : undefined} aria-label={label} aria-hidden={label ? undefined : true}/>;
}
export function Skeleton({ lines, style, ...rest }: Plain & { lines?: number | undefined }) {
  return <div aria-hidden="true" {...part("kit-skeleton", rest)} data-lines={lines} style={lines ? css(style, { "--lines": lines }) : style}/>;
}
export function Message({ tone = "flat", ...rest }: Part<HTMLParagraphElement> & { tone?: Tone | undefined }) {
  return <p role={tone === "down" ? "alert" : "status"} {...part("kit-message", rest)} data-tone={tone}/>;
}
export function Alert({ title, tone = "flat", icon, actions, onClose, closeLabel = "Close", children, ...rest }: Omit<Box, "title" | "onClose"> & { title: Slot; tone?: Tone | undefined; icon?: Slot; actions?: Slot; onClose?: (() => void) | undefined; closeLabel?: string | undefined }) {
  return <div role="note" {...part("kit-message kit-alert", rest)} data-tone={tone}>
    {has(icon) && <span className="kit-alert-icon" aria-hidden="true">{icon}</span>}
    <div><strong>{title}</strong>{has(children) && <div>{children}</div>}</div>{actions}
    {onClose && <button type="button" className="kit-alert-close" aria-label={closeLabel} onClick={() => onClose()}>×</button>}
  </div>;
}
