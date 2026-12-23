import { Button } from "@/registry/new-york-v4/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/new-york-v4/ui/popover";
import { words } from "../page/data.js";
export default ({ row }: { row: any }) => <Popover><PopoverTrigger asChild><Button variant="outline">{row.text}</Button></PopoverTrigger><PopoverContent aria-label={row.name}><p>{row.about}</p><p>{words}</p></PopoverContent></Popover>;
