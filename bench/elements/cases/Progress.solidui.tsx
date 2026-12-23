import { Progress } from "~/registry/ui/progress";
export default (props: { row: any }) => <Progress aria-label={props.row.name} value={props.row.percent}/>;
