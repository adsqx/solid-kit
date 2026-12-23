/** @jsxRuntime automatic */
/** @jsxImportSource react */
import type { ElementType } from "react";
import { cls, type Native, type As, type Slot } from "./presentation";
import "../../src/button.css";

export type ButtonLook = {
  look?: "solid" | "soft" | "quiet" | "icon" | "chip" | "tile" | "text" | undefined;
  tone?: "up" | "down" | undefined;
};
export type KitButtonProps = Native<"button"> & ButtonLook & { busy?: boolean | undefined };
export function KitButton({ look = "soft", tone, busy, className, type = "button", ...rest }: KitButtonProps) {
  return <button {...rest} className={cls("kit-button", className)} type={type} data-look={look} data-tone={tone} aria-busy={busy || rest["aria-busy"]}/>;
}
export function KitLink<C extends ElementType = "a">({ as, arrow, look = "text", tone, className, children, ...rest }: As<C, ButtonLook & { arrow?: boolean | undefined; children?: Slot }>) {
  const Link: ElementType = as ?? "a";
  return <Link {...rest} className={cls("kit-button", className)} data-look={look} data-tone={tone}>{children}{arrow && <span aria-hidden="true">→</span>}</Link>;
}
