/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { cls, type Part } from "./presentation";
import type { Tone } from "./values";
import "../../src/badge.css";

export function Badge({ className, tone = "flat", ...rest }: Part<HTMLSpanElement> & { tone?: Tone | "accent" | undefined }) {
  return <span {...rest} className={cls("kit-badge", className)} data-tone={tone}/>;
}
