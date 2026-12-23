import { Show, createSignal } from "solid-js";
import { words } from "../page/data.js";
export default (props: { row: any }) => {
  const [open, set] = createSignal(false);
  return <div class="over short" onKeyDown={event => { if (event.key === "Escape") set(false); }}><button type="button" class="button" aria-haspopup="dialog" aria-expanded={open()} onClick={() => set(!open())}>{props.row.text}</button>
    <Show when={open()}><div class="panel" role="dialog" aria-label={props.row.name}><p>{props.row.about}</p><p>{words}</p></div></Show></div>;
};
