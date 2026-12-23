// What the browser gives its own controls and a control made of a button has to bring along: the check of a form and a way back to nothing.
import { Show } from "solid-js";
import { KitButton } from "./button";
import { CloseIcon } from "./icons";

/** While nothing is chosen this stops the form and says so, as a native field does. */
export const Must = (props: { when: boolean | undefined; focus: () => void }) => <Show when={props.when}><input class="kit-must" required tabindex="-1" aria-hidden="true" onFocus={() => props.focus()}/></Show>;

export type ClearProps = { /** Puts a button in the control that takes the choice back. */ onClear?: (() => void) | undefined; clearLabel?: string | undefined };
export const Clear = (props: ClearProps & { when: boolean; focus: () => void }) => <Show when={props.onClear && props.when}>
  <KitButton look="icon" class="kit-field-clear" aria-label={props.clearLabel ?? "Clear"} onClick={() => { props.onClear?.(); props.focus(); }}><CloseIcon/></KitButton></Show>;
