import { For } from "solid-js";
import { few, nothing } from "../page/data.js";
export default (props: { row: any }) => <div role="radiogroup" aria-label={props.row.name}><For each={few}>{option =>
  <label class="option"><input type="radio" name={"radio" + props.row.id} value={option.value} checked={props.row.pick === option.value} onChange={nothing}/><span>{option.label}</span></label>}</For></div>;
