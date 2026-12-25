// A small label. Its own file: selects and tags show one without the rest of values.
import { root, type Part } from "./presentation";
import type { Tone } from "./values";
import "./badge.css";

export function Badge(props: Part<HTMLSpanElement> & { tone?: Tone | "accent" | undefined }) {
  const attrs = root(props, ["tone"], "kit-badge", { get "data-tone"() { return props.tone ?? "flat"; } });
  return <span {...attrs}/>;
}
