import { Skeleton } from "@adsq/solid-kit";
export default (props: { row: any }) => <Skeleton style={{ width: props.row.percent + 40 + "px", height: "16px" }}/>;
