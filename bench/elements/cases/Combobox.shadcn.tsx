import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/registry/new-york-v4/ui/combobox";
import { Label } from "@/registry/new-york-v4/ui/label";
import { nothing, options } from "../page/data.js";
export default ({ row }: { row: any }) => <div className="grid gap-3"><Label htmlFor={"combo" + row.id}>{row.name}</Label><Combobox items={options} value={options.find(item => item.value === row.pick)} onValueChange={nothing}><ComboboxInput id={"combo" + row.id}/>
  <ComboboxContent><ComboboxEmpty>No items found.</ComboboxEmpty><ComboboxList>{(item: any) => <ComboboxItem key={item.value} value={item}>{item.label}</ComboboxItem>}</ComboboxList></ComboboxContent></Combobox></div>;
