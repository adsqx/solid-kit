import { Switch } from "@adsq/solid-kit";
import { nothing } from "../page/data.js";
export default (props: { row: any }) => <Switch checked={props.row.on} onChange={nothing}>{props.row.text}</Switch>;
