import { type JSX, type ValidComponent } from "solid-js";
import { Dynamic } from "solid-js/web";
import { fixed, root, type As } from "./presentation";
import "./button.css";

export type ButtonLook = {
  /** solid: the main action, chip: small and repeated, tile: a choice with a picture, text: a bare link. */
  look?: "solid" | "soft" | "quiet" | "icon" | "chip" | "tile" | "text" | undefined; tone?: "up" | "down" | undefined;
};
export type KitButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & ButtonLook & { busy?: boolean | undefined };
export function KitButton(props: KitButtonProps) {
  const attrs = root(props, ["look", "tone", "busy"], "kit-button", {
    get type() { return props.type ?? "button"; }, get "data-look"() { return props.look ?? "soft"; }, get "data-tone"() { return props.tone; }, get "aria-busy"() { return props.busy || props["aria-busy"]; },
  });
  return <button {...attrs}/>;
}
/** The same looks for a link; `arrow` marks the way to another page. `as` takes a router's own link. */
export function KitLink<C extends ValidComponent = "a">(props: As<C, ButtonLook & { arrow?: boolean | undefined; children?: JSX.Element }>) {
  const own = props as As<"a", ButtonLook & { arrow?: boolean | undefined; children?: JSX.Element }>;
  const attrs = root(own, ["look", "tone", "arrow", "as", "children"], "kit-button", { get "data-look"() { return own.look ?? "text"; }, get "data-tone"() { return own.tone; } });
  const inside = () => <>{own.children}{own.arrow && <span aria-hidden="true">→</span>}</>;
  return fixed(own, "as") && !own.as ? <a {...attrs}>{/*@once*/ inside()}</a> : <Dynamic component={own.as ?? "a"} {...attrs}>{inside()}</Dynamic>;
}
