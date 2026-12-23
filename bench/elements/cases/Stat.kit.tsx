import { Stat } from "@adsq/solid-kit";
export default (props: { row: any }) => <Stat label={props.row.name} value={props.row.value} detail={props.row.change} tone={props.row.tone}/>;
