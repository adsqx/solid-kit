import { For, Show, createSignal } from "solid-js";
import { actions } from "../page/data.js";
export default (props: { row: any }) => {
  const [open, set] = createSignal(false);
  return <div class="over short" onKeyDown={event => { if (event.key === "Escape") set(false); }}><button type="button" class="button" aria-haspopup="menu" aria-expanded={open()} onClick={() => set(!open())}>{props.row.text}</button>
    <Show when={open()}><div class="panel list" role="menu" aria-label={props.row.text}><For each={actions}>{item => <button type="button" role="menuitem" tabindex="-1" onClick={() => set(false)}><span>{item.label}</span></button>}</For></div></Show></div>;
};
