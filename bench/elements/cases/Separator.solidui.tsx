import { Separator } from "~/registry/ui/separator";
export default (props: { row: any }) => <Separator orientation={props.row.on ? "vertical" : "horizontal"}/>;
