import { For } from "solid-js";
import { nothing, options } from "../page/data.js";
export default (props: { row: any }) => <div class="card"><div class="field"><input type="text" role="combobox" aria-label="Search" aria-expanded="true" placeholder="Search" onInput={nothing}/></div>
  <div class="list" role="listbox" aria-label="Search"><div class="soft" role="presentation">Actions</div><div role="option" aria-selected="false">{props.row.text}</div><For each={options}>{item => <div role="option" aria-selected="false">{item.label}</div>}</For></div></div>;
