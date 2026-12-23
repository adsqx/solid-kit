import { Badge } from "@adsq/solid-kit";
export default (props: { row: any }) => <Badge tone={props.row.tone}>{props.row.change}</Badge>;
