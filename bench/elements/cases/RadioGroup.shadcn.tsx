import { Label } from "@/registry/new-york-v4/ui/label";
import { RadioGroup, RadioGroupItem } from "@/registry/new-york-v4/ui/radio-group";
import { few, nothing } from "../page/data.js";
export default ({ row }: { row: any }) => <RadioGroup aria-label={row.name} value={row.pick} onValueChange={nothing}>{few.map(option =>
  <div key={option.value} className="flex items-center gap-3"><RadioGroupItem value={option.value} id={option.value + row.id}/><Label htmlFor={option.value + row.id}>{option.label}</Label></div>)}</RadioGroup>;
