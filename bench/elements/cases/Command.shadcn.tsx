import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/registry/new-york-v4/ui/command";
import { options } from "../page/data.js";
export default ({ row }: { row: any }) => <Command><CommandInput placeholder="Search"/><CommandList><CommandEmpty>No results found.</CommandEmpty>
  <CommandGroup heading="Actions"><CommandItem>{row.text}</CommandItem>{options.map(item => <CommandItem key={item.value}>{item.label}</CommandItem>)}</CommandGroup></CommandList></Command>;
