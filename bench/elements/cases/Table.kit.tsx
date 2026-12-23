import { Table } from "@adsq/solid-kit";
export const Frame = (props: { children: any }) => <Table label="Accounts" head={<tr><th>Account</th><th>Units</th><th>Change</th><th>Region</th></tr>}>{props.children}</Table>;
export default (props: { row: any }) => <tr><td>{props.row.name}</td><td>{props.row.value}</td><td data-tone={props.row.tone}>{props.row.change}</td><td>{props.row.note}</td></tr>;
