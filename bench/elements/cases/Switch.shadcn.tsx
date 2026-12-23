import { Label } from "@/registry/new-york-v4/ui/label";
import { Switch } from "@/registry/new-york-v4/ui/switch";
import { nothing } from "../page/data.js";
export default ({ row }: { row: any }) => <div className="flex items-center gap-2"><Switch id={"switch" + row.id} checked={row.on} onCheckedChange={nothing}/><Label htmlFor={"switch" + row.id}>{row.text}</Label></div>;
