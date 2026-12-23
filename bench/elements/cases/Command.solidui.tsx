import { For } from "solid-js";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "~/registry/ui/command";
import { options } from "../page/data.js";
export default (props: { row: any }) => <Command><CommandInput placeholder="Search"/><CommandList><CommandEmpty>No results found.</CommandEmpty>
  <CommandGroup heading="Actions"><CommandItem>{props.row.text}</CommandItem><For each={options}>{item => <CommandItem>{item.label}</CommandItem>}</For></CommandGroup></CommandList></Command>;
