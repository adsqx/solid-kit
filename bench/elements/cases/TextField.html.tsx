import { nothing } from "../page/data.js";
export default (props: { row: any }) => <div class="field"><label for={"field" + props.row.id}>{props.row.name}</label><div><input type="text" id={"field" + props.row.id} value={props.row.text} onInput={nothing}/></div></div>;
