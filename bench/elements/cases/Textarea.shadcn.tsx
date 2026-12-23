import { Label } from "@/registry/new-york-v4/ui/label";
import { Textarea } from "@/registry/new-york-v4/ui/textarea";
import { nothing } from "../page/data.js";
export default ({ row }: { row: any }) => <div className="grid w-full gap-3"><Label htmlFor={"area" + row.id}>{row.name}</Label><Textarea id={"area" + row.id} value={row.text} onChange={nothing}/></div>;
