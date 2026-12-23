import { Button } from "@/registry/new-york-v4/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/registry/new-york-v4/ui/dropdown-menu";
import { actions } from "../page/data.js";
export default ({ row }: { row: any }) => <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline">{row.text}</Button></DropdownMenuTrigger><DropdownMenuContent>{actions.map(item => <DropdownMenuItem key={item.id}>{item.label}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>;
