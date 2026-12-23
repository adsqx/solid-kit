import { RadioGroup } from "@adsq/solid-kit";
import { few, nothing } from "../page/data.js";
export default (props: { row: any }) => <RadioGroup label={props.row.name} options={few} value={props.row.pick} onChange={nothing}/>;
