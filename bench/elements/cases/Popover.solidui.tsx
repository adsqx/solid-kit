import { Button } from "~/registry/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "~/registry/ui/popover";
import { words } from "../page/data.js";
export default (props: { row: any }) => <Popover><PopoverTrigger as={Button<"button">} variant="outline">{props.row.text}</PopoverTrigger><PopoverContent aria-label={props.row.name}><p>{props.row.about}</p><p>{words}</p></PopoverContent></Popover>;
