import { Checkbox } from "@/registry/new-york-v4/ui/checkbox";
import { Label } from "@/registry/new-york-v4/ui/label";
import { nothing } from "../page/data.js";
export default ({ row }: { row: any }) => <div className="flex items-center gap-3"><Checkbox id={"check" + row.id} checked={row.on} onCheckedChange={nothing}/><Label htmlFor={"check" + row.id}>{row.text}</Label></div>;
