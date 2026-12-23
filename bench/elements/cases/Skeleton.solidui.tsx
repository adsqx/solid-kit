import { Skeleton } from "~/registry/ui/skeleton";
export default (props: { row: any }) => <Skeleton width={props.row.percent + 40} height={16}/>;
