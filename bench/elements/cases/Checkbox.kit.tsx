import { Checkbox } from "@adsq/solid-kit";
import { nothing } from "../page/data.js";
export default (props: { row: any }) => <Checkbox checked={props.row.on} onChange={nothing}>{props.row.text}</Checkbox>;
