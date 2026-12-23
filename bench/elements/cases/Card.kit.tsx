import { Card } from "@adsq/solid-kit";
import { words } from "../page/data.js";
export default (props: { row: any }) => <Card title={props.row.name} hint={props.row.note} footer={props.row.change}>{props.row.text} {words}</Card>;
