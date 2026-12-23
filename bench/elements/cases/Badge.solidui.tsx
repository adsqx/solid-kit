import { Badge } from "~/registry/ui/badge";
export default (props: { row: any }) => <Badge variant={props.row.on ? "success" : "error"}>{props.row.change}</Badge>;
