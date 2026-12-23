import { Skeleton } from "@/registry/new-york-v4/ui/skeleton";
export default ({ row }: { row: any }) => <Skeleton style={{ width: row.percent + 40, height: 16 }}/>;
