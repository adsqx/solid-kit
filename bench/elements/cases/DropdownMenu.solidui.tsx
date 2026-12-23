import { For } from "solid-js";
import { Button } from "~/registry/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "~/registry/ui/dropdown-menu";
import { actions } from "../page/data.js";
export default (props: { row: any }) => <DropdownMenu><DropdownMenuTrigger as={Button<"button">} variant="outline">{props.row.text}</DropdownMenuTrigger><DropdownMenuContent><For each={actions}>{item => <DropdownMenuItem>{item.label}</DropdownMenuItem>}</For></DropdownMenuContent></DropdownMenu>;
