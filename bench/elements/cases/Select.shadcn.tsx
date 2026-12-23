import { Label } from "@/registry/new-york-v4/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/new-york-v4/ui/select";
import { nothing, options } from "../page/data.js";
export default ({ row }: { row: any }) => <div className="grid gap-3"><Label htmlFor={"select" + row.id}>{row.name}</Label><Select value={row.pick} onValueChange={nothing}><SelectTrigger id={"select" + row.id} className="w-full"><SelectValue/></SelectTrigger>
  <SelectContent>{options.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent></Select></div>;
