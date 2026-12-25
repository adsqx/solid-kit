/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { css, part, type Part, type Slot } from "./presentation";
import "../../src/loader.css";

/** A wait that says what it is waiting for. `value` is 0 to 100; without one the bar runs. */
export function Loader({ label, note, value, ...rest }: Omit<Part<HTMLDivElement>, "children"> & { label: string; note?: Slot; value?: number | undefined }) {
  const at = value === undefined ? undefined : Math.min(100, Math.max(0, value)), shown = at === undefined ? undefined : Math.round(at);
  return <div {...part("kit-loader", rest)}><span className="kit-loader-label">{label}</span><span className="kit-loader-note" aria-live="polite">{note}</span>{shown !== undefined && <span className="kit-loader-value" aria-hidden="true">{shown} %</span>}
    <div className="kit-loader-bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown} data-busy={at === undefined ? "" : undefined} style={css(undefined, { "--at": (at ?? 0) / 100 })}/></div>;
}
