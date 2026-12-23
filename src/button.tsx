import { splitProps, type JSX, type ValidComponent } from "solid-js";
import { Dynamic } from "solid-js/web";
import { root } from "./presentation";
import "./button.css";

export type ButtonLook = {
  /** solid: the main action, chip: small and repeated, tile: a choice with a picture, text: a bare link. */
  look?: "solid" | "soft" | "quiet" | "icon" | "chip" | "tile" | "text" | undefined; tone?: "up" | "down" | undefined;
};
export type KitButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & ButtonLook & { busy?: boolean | undefined };
export function KitButton(props: KitButtonProps) {
  const [own, rest] = splitProps(props, ["look", "tone", "busy", "aria-busy"]), attrs = root("kit-button", rest);
  return <button type="button" {...attrs} data-look={own.look ?? "soft"} data-tone={own.tone} aria-busy={own.busy || own["aria-busy"]}/>;
}
/** The same looks for a link; `arrow` marks the way to another page. `as` takes a router's own link. */
export function KitLink(props: JSX.AnchorHTMLAttributes<HTMLAnchorElement> & ButtonLook & { arrow?: boolean | undefined; as?: ValidComponent | undefined }) {
  const [own, rest] = splitProps(props, ["look", "tone", "arrow", "as", "children"]), attrs = root("kit-button", rest);
  return <Dynamic component={own.as ?? "a"} {...attrs} data-look={own.look ?? "text"} data-tone={own.tone}>{own.children}{own.arrow && <span aria-hidden="true">→</span>}</Dynamic>;
}
