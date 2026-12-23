import { Progress } from "@adsq/solid-kit";
export default (props: { row: any }) => <Progress label={props.row.name} value={props.row.percent}/>;
