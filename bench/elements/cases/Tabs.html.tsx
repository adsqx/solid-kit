import { For } from "solid-js";
import { few } from "../page/data.js";
export default (props: { row: any }) => { const id = (tab: string) => "tab" + props.row.id + tab; return <div class="tabs">
  <div role="tablist"><For each={few}>{tab => <button type="button" role="tab" id={id(tab.value)} aria-controls={id(tab.value) + "panel"} aria-selected={props.row.pick === tab.value} tabindex={props.row.pick === tab.value ? 0 : -1}>{tab.label}</button>}</For></div>
  <For each={few}>{tab => <div role="tabpanel" id={id(tab.value) + "panel"} aria-labelledby={id(tab.value)} tabindex="0" hidden={props.row.pick !== tab.value}>{tab.label}: {props.row.text}</div>}</For></div>; };
