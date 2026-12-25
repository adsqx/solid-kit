// A wait that says what it is waiting for. The bar is moved, not resized, so nothing is laid out while it fills.
import { Show } from "solid-js";
import { root, type Part, type Slot } from "./presentation";
import "./loader.css";

/** `value` is 0 to 100; without one the bar runs. */
export function Loader(props: Omit<Part<HTMLDivElement>, "children"> & { label: string; note?: Slot; value?: number | undefined }) {
  const attrs = root(props, ["label", "note", "value"], "kit-loader");
  const at = () => props.value === undefined ? undefined : Math.min(100, Math.max(0, props.value));
  return <div {...attrs}><span class="kit-loader-label">{props.label}</span><span class="kit-loader-note" aria-live="polite">{props.note}</span><Show when={at() !== undefined}><span class="kit-loader-value" aria-hidden="true">{Math.round(at()!)} %</span></Show>
    <div class="kit-loader-bar" role="progressbar" aria-label={props.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={at() === undefined ? undefined : Math.round(at()!)} data-busy={at() === undefined ? "" : undefined} style={{ "--at": (at() ?? 0) / 100 }}/></div>;
}
