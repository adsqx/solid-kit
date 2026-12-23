import One, { Frame } from "./Table.solidui";
import { For } from "solid-js";
export const note = "the Table recipe, all rows are mounted";
export const All = (props: { rows: any[] }) => <div style={{ height: "600px", overflow: "auto" }}><Frame><For each={props.rows}>{row => <One row={row}/>}</For></Frame></div>;
