import { DataTable } from "@adsq/solid-kit";
const columns = [
  { id: "name", head: "Account", cell: (row: any) => row().name }, { id: "value", head: "Units", cell: (row: any) => row().value },
  { id: "change", head: "Change", cell: (row: any) => row().change }, { id: "note", head: "Region", cell: (row: any) => row().note },
];
export const partial = 12, note = "only the rows in view are mounted";
export const All = (props: { rows: any[] }) => <DataTable label="Accounts" height="600px" rows={props.rows} by={row => row.id} columns={columns}/>;
