import { Select } from "@adsq/solid-kit";
import { nothing, options } from "../page/data.js";
export default (props: { row: any }) => <Select label={props.row.name} options={options} value={props.row.pick} onValueChange={nothing}/>;
