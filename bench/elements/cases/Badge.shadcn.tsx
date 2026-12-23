import { Badge } from "@/registry/new-york-v4/ui/badge";
export default ({ row }: { row: any }) => <Badge variant={row.on ? "secondary" : "destructive"}>{row.change}</Badge>;
