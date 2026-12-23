import { nothing } from "../page/data.js";
export default (props: { row: any }) => <label class="option"><input type="checkbox" role="switch" checked={props.row.on} onChange={nothing}/><span>{props.row.text}</span></label>;
