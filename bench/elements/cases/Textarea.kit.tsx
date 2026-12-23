import { TextAreaField } from "@adsq/solid-kit";
import { nothing } from "../page/data.js";
export default (props: { row: any }) => <TextAreaField label={props.row.name} value={props.row.text} onInput={nothing}/>;
