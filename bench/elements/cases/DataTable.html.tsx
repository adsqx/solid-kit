import One, { Frame } from "./Table.html";
import { For } from "solid-js";
export const note = "all rows are mounted";
export const All = (props: { rows: any[] }) => <div class="scroll"><Frame><For each={props.rows}>{row => <One row={row}/>}</For></Frame></div>;
