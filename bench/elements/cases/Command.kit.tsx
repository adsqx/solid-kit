import { Command } from "@adsq/solid-kit";
import { options } from "../page/data.js";
const rest = options.map(item => ({ ...item, group: "Actions" }));
export default (props: { row: any }) => <Command label="Search" items={[{ value: "first", label: props.row.text, group: "Actions" }, ...rest]}/>;
