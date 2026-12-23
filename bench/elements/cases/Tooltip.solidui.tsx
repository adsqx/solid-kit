import { Button } from "~/registry/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/registry/ui/tooltip";
export default (props: { row: any }) => <Tooltip openDelay={0} closeDelay={0}><TooltipTrigger as={Button<"button">} variant="outline">{props.row.text}</TooltipTrigger><TooltipContent>{props.row.about}</TooltipContent></Tooltip>;
