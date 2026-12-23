import { Progress } from "@/registry/new-york-v4/ui/progress";
export default ({ row }: { row: any }) => <Progress aria-label={row.name} value={row.percent}/>;
