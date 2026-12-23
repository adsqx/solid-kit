import { Input } from "@/registry/new-york-v4/ui/input";
import { Label } from "@/registry/new-york-v4/ui/label";
import { nothing } from "../page/data.js";
export default ({ row }: { row: any }) => <div className="grid w-full items-center gap-3"><Label htmlFor={"field" + row.id}>{row.name}</Label><Input type="text" id={"field" + row.id} value={row.text} onChange={nothing}/></div>;
