import { memo } from "react";
import One, { Frame } from "./Table.shadcn";
const Row = memo(One);
export const note = "the Table recipe with memoized rows, all rows are mounted";
export const All = ({ rows }: { rows: any[] }) => <div style={{ height: 600, overflow: "auto" }}><Frame>{rows.map(row => <Row key={row.id} row={row}/>)}</Frame></div>;
