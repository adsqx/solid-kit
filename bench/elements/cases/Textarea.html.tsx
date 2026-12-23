import { nothing } from "../page/data.js";
export default (props: { row: any }) => <div class="field"><label for={"area" + props.row.id}>{props.row.name}</label><div><textarea id={"area" + props.row.id} value={props.row.text} onInput={nothing}/></div></div>;
