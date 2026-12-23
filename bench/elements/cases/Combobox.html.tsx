import { For, Show, createSignal } from "solid-js";
import { labelOf, nothing, options } from "../page/data.js";
export default (props: { row: any }) => {
  const [open, set] = createSignal(false);
  return <div class="over" onKeyDown={event => { if (event.key === "Escape") set(false); }}><div class="field"><label for={"combo" + props.row.id}>{props.row.name}</label><div><input type="text" id={"combo" + props.row.id} role="combobox" autocomplete="off" aria-autocomplete="list" aria-expanded={open()} value={labelOf(props.row.pick)} onInput={nothing} onClick={() => set(true)}/></div></div>
    <Show when={open()}><div class="panel" role="presentation"><div class="list" role="listbox" aria-label={props.row.name}><For each={options}>{item => <div role="option" aria-selected={props.row.pick === item.value} onClick={() => set(false)}>{item.label}</div>}</For></div></div></Show></div>;
};
